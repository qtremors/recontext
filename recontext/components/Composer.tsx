"use client";

import { ArrowUp, CornerDownRight } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { captureAction } from "@/app/actions";
import { applySlashCompletion, INBOX_SLUG, parseCapture, rankSlugs, slashQueryAt } from "@/lib/capture";
import { cn } from "@/lib/cn";
import type { ProjectOption } from "@/lib/data";

type ComposerProps = {
  projects: ProjectOption[];
  /** Thread the composer sits in; text without `/slug` lands here. Null is the Inbox. */
  threadSlug: string | null;
  threadLabel: string;
};

const INBOX_OPTION: ProjectOption = { slug: INBOX_SLUG, name: "Inbox" };

export function Composer({ projects, threadSlug, threadLabel }: ComposerProps) {
  const [text, setText] = useState("");
  const [caret, setCaret] = useState(0);
  const [highlight, setHighlight] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ slug: string | null } | null>(null);
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLTextAreaElement>(null);

  const query = dismissed ? null : slashQueryAt(text, caret);
  const suggestions = useMemo(
    () => (query === null ? [] : rankSlugs([INBOX_OPTION, ...projects], query)),
    [projects, query],
  );
  const menuOpen = suggestions.length > 0;
  const active = Math.min(highlight, Math.max(suggestions.length - 1, 0));

  const parsed = parseCapture(text);
  const target = describeTarget(parsed.slug, projects, threadLabel);

  function update(value: string, position: number) {
    setText(value);
    setCaret(position);
    setHighlight(0);
    setDismissed(false);
    setError(null);
  }

  function complete(slug: string) {
    const next = applySlashCompletion(text, slug);
    update(next.text, next.caret);
    setDismissed(true);
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(next.caret, next.caret);
    });
  }

  function submit() {
    if (pending || !parsed.body) return;
    const value = text;
    startTransition(async () => {
      const result = await captureAction(value, threadSlug);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const landed = result.data.project?.slug ?? null;
      update("", 0);
      setSaved(landed === threadSlug ? null : { slug: landed });
      input.current?.focus();
    });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return;
    if (menuOpen) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        setHighlight((active + step + suggestions.length) % suggestions.length);
        return;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        complete(suggestions[active].slug);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setDismissed(true);
        return;
      }
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <div className="border-t border-border bg-surface/80 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:px-6">
      <div className="relative mx-auto max-w-3xl">
        {menuOpen && (
          <ul
            role="listbox"
            aria-label="Projects"
            className="absolute right-0 bottom-full left-0 z-10 mb-2 max-h-72 overflow-y-auto rounded-2xl border border-border bg-surface py-1 shadow-lg"
          >
            {suggestions.map((option, index) => (
              <li key={option.slug} role="option" aria-selected={index === active}>
                <button
                  type="button"
                  // Keep focus in the textarea while picking.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => complete(option.slug)}
                  onMouseEnter={() => setHighlight(index)}
                  className={cn(
                    "flex w-full items-baseline gap-2 px-4 py-2 text-left",
                    index === active && "bg-accent-soft text-accent",
                  )}
                >
                  <span className="font-mono text-sm">/{option.slug}</span>
                  {option.name.toLowerCase() !== option.slug && <span className="truncate text-xs text-muted">{option.name}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mb-1.5 flex min-h-5 items-center gap-2 px-2 text-xs">
          {error ? (
            <span role="alert" className="text-danger">
              {error}
            </span>
          ) : saved && !text ? (
            <span className="text-done">
              Saved to{" "}
              <Link href={saved.slug ? `/p/${saved.slug}` : "/inbox"} className="underline underline-offset-2">
                {saved.slug ? `/${saved.slug}` : "Inbox"}
              </Link>
            </span>
          ) : (
            <span className={cn("flex items-center gap-1", target.unknown ? "text-warn" : "text-muted")}>
              <CornerDownRight className="size-3" />
              {target.label}
            </span>
          )}
        </div>

        <div className="flex items-end gap-2 rounded-3xl border border-border bg-bg p-1.5 pl-4 focus-within:border-accent">
          <textarea
            ref={input}
            value={text}
            onChange={(event) => update(event.target.value, event.target.selectionStart)}
            onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder="/project idea"
            aria-label="New idea"
            enterKeyHint="send"
            autoComplete="off"
            spellCheck
            className="auto-grow max-h-60 min-h-6 flex-1 resize-none bg-transparent py-1.5 leading-6 outline-none placeholder:text-muted"
          />
          <button
            type="button"
            onClick={submit}
            disabled={pending || !parsed.body || target.unknown}
            aria-label="Save idea"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg transition disabled:opacity-40"
          >
            <ArrowUp className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function describeTarget(slug: string | null, projects: ProjectOption[], threadLabel: string): { label: string; unknown: boolean } {
  if (slug === null) return { label: threadLabel, unknown: false };
  if (slug === INBOX_SLUG) return { label: "Inbox", unknown: false };
  if (projects.some((p) => p.slug === slug)) return { label: `/${slug}`, unknown: false };
  return { label: `No project called /${slug}`, unknown: true };
}
