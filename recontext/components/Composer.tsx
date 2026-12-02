"use client";

import { ArrowUp, ChevronDown, Hash, Inbox } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ActionResult } from "@/app/actions";
import { ProjectPicker } from "@/components/ProjectPicker";
import { Sheet } from "@/components/ui";
import { applySlashCompletion, INBOX_SLUG, parseCapture, rankSlugs, slashQueryAt } from "@/lib/capture";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import type { ProjectOption } from "@/lib/data";
import type { IdeaView } from "@/lib/services/ideas";

type ComposerProps = {
  projects: ProjectOption[];
  /** Thread the composer sits in; text without `/slug` lands here. Null is the Inbox. */
  threadSlug: string | null;
  threadLabel: string;
  onCapture: (text: string) => Promise<ActionResult<IdeaView>>;
};

const INBOX_OPTION: ProjectOption = { slug: INBOX_SLUG, name: "Inbox" };

export function Composer({ projects, threadSlug, threadLabel, onCapture }: ComposerProps) {
  const [text, setText] = useState("");
  const [caret, setCaret] = useState(0);
  const [highlight, setHighlight] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [picking, setPicking] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);

  // "/" anywhere outside a field jumps into the composer with a slash typed.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable], dialog")) return;
      event.preventDefault();
      const field = input.current;
      if (!field) return;
      field.focus();
      if (!field.value) {
        setText("/");
        setCaret(1);
        setDismissed(false);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const query = dismissed ? null : slashQueryAt(text, caret);
  const suggestions = useMemo(
    () => (query === null ? [] : rankSlugs([INBOX_OPTION, ...projects], query)),
    [projects, query],
  );
  const menuOpen = suggestions.length > 0;
  const active = Math.min(highlight, Math.max(suggestions.length - 1, 0));

  const parsed = parseCapture(text);
  const target = describeTarget(parsed.slug, projects, threadSlug, threadLabel);
  const canSend = !sending && parsed.body.length > 0 && !target.unknown;

  function update(value: string, position: number) {
    setText(value);
    setCaret(position);
    setHighlight(0);
    setDismissed(false);
    setError(null);
    setSaved(null);
  }

  function focusAt(position: number) {
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(position, position);
    });
  }

  function complete(slug: string) {
    const next = applySlashCompletion(text, slug);
    update(next.text, next.caret);
    setDismissed(true);
    focusAt(next.caret);
  }

  /** Picking from the destination chip rewrites the leading /slug, or removes it for this thread. */
  function pickTarget(slug: string) {
    setPicking(false);
    const body = parsed.slug !== null ? parsed.body : text.trimStart();
    const isHere = slug === (threadSlug ?? INBOX_SLUG);
    const next = isHere ? body : `/${slug} ${body}`;
    update(next, next.length);
    setDismissed(true);
    focusAt(next.length);
  }

  async function submit() {
    if (!canSend) return;
    const value = text;
    haptic("tick");
    // Clear at once; the idea shows in the list while it saves. Restore the text if it fails.
    update("", 0);
    setSending(true);
    const result = await onCapture(value);
    setSending(false);
    if (!result.ok) {
      update(value, value.length);
      setError(result.error);
      return;
    }
    const landed = result.data.project?.slug ?? null;
    if (landed !== threadSlug) setSaved(landed ?? INBOX_SLUG);
    input.current?.focus();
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
      void submit();
    }
  }

  return (
    <div className="shrink-0 bg-linear-to-t from-bg via-bg to-transparent px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
      <div className="relative mx-auto max-w-4xl">
        {menuOpen && (
          <ul
            role="listbox"
            aria-label="Projects"
            className="animate-rise absolute right-0 bottom-full left-0 z-10 mb-2 max-h-72 overflow-y-auto overscroll-contain rounded-[24px] bg-raised p-1.5 shadow-2xl shadow-black sm:right-auto sm:w-80"
          >
            {suggestions.map((option, index) => (
              <li key={option.slug} role="option" aria-selected={index === active}>
                <button
                  type="button"
                  // Keep focus in the textarea while picking.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => complete(option.slug)}
                  onMouseMove={() => setHighlight(index)}
                  className={cn(
                    "flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-left",
                    index === active ? "bg-secondary-container text-on-secondary-container" : "text-text",
                  )}
                >
                  {option.slug === INBOX_SLUG ? <Inbox className="size-4 opacity-70" /> : <Hash className="size-4 opacity-70" />}
                  <span className="truncate font-mono text-sm">{option.slug === INBOX_SLUG ? "inbox" : option.slug}</span>
                  {option.name.toLowerCase() !== option.slug && option.slug !== INBOX_SLUG && (
                    <span className="ml-auto truncate text-xs opacity-60">{option.name}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}

        {(error || saved) && (
          <div className="animate-rise mb-2 px-3 text-sm">
            {error ? (
              <span role="alert" className="text-error">
                {error}
              </span>
            ) : (
              <span className="text-primary">
                Saved to{" "}
                <Link href={saved === INBOX_SLUG ? "/inbox" : `/p/${saved}`} className="font-medium underline underline-offset-2">
                  {saved === INBOX_SLUG ? "Inbox" : `/${saved}`}
                </Link>
              </span>
            )}
          </div>
        )}

        <div className="flex items-end gap-2 rounded-[28px] bg-row p-1.5 ring-1 ring-transparent transition-shadow focus-within:ring-line">
          <button
            type="button"
            onClick={() => setPicking(true)}
            title="Choose where this idea goes"
            className={cn(
              "press flex h-10 max-w-[40%] shrink-0 items-center gap-1 rounded-full pr-2 pl-3 text-sm font-medium",
              target.unknown ? "bg-error-container text-on-error-container" : "bg-raised-2 text-muted hover:text-text",
            )}
          >
            <span className="truncate font-mono text-[13px]">{target.label}</span>
            <ChevronDown className="size-4 shrink-0 opacity-70" />
          </button>
          <textarea
            ref={input}
            value={text}
            onChange={(event) => update(event.target.value, event.target.selectionStart)}
            onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder="Idea, or /project idea"
            aria-label="New idea"
            enterKeyHint="send"
            autoComplete="off"
            className="auto-grow max-h-48 min-h-10 flex-1 resize-none bg-transparent px-1 py-2 text-base md:text-[15px] leading-6 outline-none placeholder:text-faint"
          />
          <button
            type="button"
            onClick={() => void submit()}
            disabled={!canSend}
            aria-label="Save idea"
            className="press flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary disabled:bg-raised-2 disabled:text-faint"
          >
            <ArrowUp className="size-5" />
          </button>
        </div>
      </div>

      <Sheet open={picking} onClose={() => setPicking(false)} title="Save To" width="sm">
        {picking && (
          <ProjectPicker
            projects={projects}
            current={target.unknown ? "" : (target.slug ?? INBOX_SLUG)}
            onPick={pickTarget}
          />
        )}
      </Sheet>
    </div>
  );
}

function describeTarget(
  slug: string | null,
  projects: ProjectOption[],
  threadSlug: string | null,
  threadLabel: string,
): { label: string; slug: string | null; unknown: boolean } {
  if (slug === null) return { label: threadLabel, slug: threadSlug, unknown: false };
  if (slug === INBOX_SLUG) return { label: "Inbox", slug: INBOX_SLUG, unknown: false };
  if (projects.some((p) => p.slug === slug)) return { label: `/${slug}`, slug, unknown: false };
  return { label: `/${slug}?`, slug: null, unknown: true };
}
