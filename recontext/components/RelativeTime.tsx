"use client";

import { useSyncExternalStore } from "react";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// One shared clock for every timestamp on the page, ticking once a minute.
let now = 0;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  timer ??= setInterval(() => {
    now = Date.now();
    listeners.forEach((notify) => notify());
  }, MINUTE);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

function getSnapshot(): number {
  if (now === 0 || Date.now() - now >= MINUTE) now = Date.now();
  return now;
}

/** Zero during server rendering and hydration, so local time never causes a mismatch. */
const getServerSnapshot = () => 0;

/** Current time to the minute after hydration; 0 before it. */
export function useNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Local day key and label for grouping. Before hydration it falls back to the UTC date. */
export function dayOf(iso: string, current: number): { key: string; label: string } {
  if (!current) return { key: iso.slice(0, 10), label: iso.slice(0, 10) };
  const date = new Date(iso);
  const today = new Date(current);
  const yesterday = new Date(current - DAY);
  const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  if (sameDay(date, today)) return { key, label: "Today" };
  if (sameDay(date, yesterday)) return { key, label: "Yesterday" };
  const sameYear = date.getFullYear() === today.getFullYear();
  return {
    key,
    label: date.toLocaleDateString(undefined, {
      weekday: current - date.getTime() < 7 * DAY ? "long" : "short",
      day: "numeric",
      month: "short",
      year: sameYear ? undefined : "numeric",
    }),
  };
}

function format(date: Date, current: number, mode: "relative" | "clock"): string {
  const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (mode === "clock") return time;
  const diff = current - date.getTime();
  if (diff < MINUTE) return "Just now";
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m ago`;
  if (diff < DAY && sameDay(date, new Date(current))) return time;
  if (diff < 7 * DAY) return `${date.toLocaleDateString(undefined, { weekday: "short" })} ${time}`;
  const sameYear = new Date(current).getFullYear() === date.getFullYear();
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: sameYear ? undefined : "numeric" });
}

/** "clock" shows only the time, for rows under a day heading. */
export function RelativeTime({ iso, mode = "relative" }: { iso: string; mode?: "relative" | "clock" }) {
  const current = useNow();
  const date = new Date(iso);
  return (
    <time dateTime={iso} title={current ? date.toLocaleString() : iso} suppressHydrationWarning>
      {current ? format(date, current, mode) : iso.slice(11, 16)}
    </time>
  );
}
