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

function format(date: Date, current: number): string {
  const diff = current - date.getTime();
  if (diff < MINUTE) return "Just now";
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m ago`;
  const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (diff < DAY && new Date(current).getDate() === date.getDate()) return time;
  if (diff < 7 * DAY) return `${date.toLocaleDateString(undefined, { weekday: "short" })} ${time}`;
  const sameYear = new Date(current).getFullYear() === date.getFullYear();
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: sameYear ? undefined : "numeric" });
}

export function RelativeTime({ iso }: { iso: string }) {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const date = new Date(iso);
  return (
    <time dateTime={iso} title={current ? date.toLocaleString() : iso}>
      {current ? format(date, current) : iso.slice(0, 10)}
    </time>
  );
}
