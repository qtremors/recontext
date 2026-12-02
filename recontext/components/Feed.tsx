"use client";

import {
  ArrowDown,
  Bot,
  Check,
  CircleCheck,
  CircleSlash,
  Copy,
  CornerUpRight,
  Ellipsis,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { Fragment, useEffect, useLayoutEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import {
  captureAction,
  deleteIdeaAction,
  editIdeaAction,
  moveIdeaAction,
  olderIdeasAction,
  setStatusAction,
  type ActionResult,
} from "@/app/actions";
import { Composer } from "@/components/Composer";
import { LoadingIndicator } from "@/components/LoadingIndicator";
import { ProjectPicker } from "@/components/ProjectPicker";
import { dayOf, RelativeTime, useNow } from "@/components/RelativeTime";
import { Button, ConfirmDialog, IconButton, Sheet, SheetItem } from "@/components/ui";
import { highlightParts, INBOX_SLUG, linkify, OLDER_PAGE_SIZE, parseCapture } from "@/lib/capture";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import type { ProjectOption } from "@/lib/data";
import type { IdeaStatus } from "@/lib/db/schema";
import type { IdeaView, StatusFilter } from "@/lib/services/ideas";

/** What Undo puts back, and the line shown in the idea's place meanwhile. */
type UndoInfo = { label: string; status?: IdeaStatus; projectSlug?: string };
type ListIdea = IdeaView & { pending?: boolean; undo?: UndoInfo };

type Op = { type: "upsert"; idea: ListIdea } | { type: "patch"; id: string; patch: Partial<ListIdea> } | { type: "remove"; id: string };

function reducer(state: ListIdea[], op: Op): ListIdea[] {
  switch (op.type) {
    case "upsert": {
      const rest = state.filter((idea) => idea.id !== op.idea.id);
      return [...rest, op.idea].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    }
    case "patch":
      return state.map((idea) => (idea.id === op.id ? { ...idea, ...op.patch } : idea));
    case "remove":
      return state.filter((idea) => idea.id !== op.id);
  }
}

type SheetState = { id: string; mode: "menu" | "edit" | "move" } | null;

type FeedProps = {
  /** Thread order is oldest first; search keeps its ranking. */
  ideas: IdeaView[];
  projects: ProjectOption[];
  /** Thread slug (null for the Inbox), or undefined for mixed lists like search. */
  threadSlug?: string | null;
  status?: StatusFilter;
  truncated?: boolean;
  empty: React.ReactNode;
  /** Label for the composer's default destination; no composer when omitted. */
  composerLabel?: string;
  /** Search text to mark inside each idea. */
  highlight?: string;
};

export function Feed({ ideas, projects, threadSlug, status = "all", truncated, empty, composerLabel, highlight }: FeedProps) {
  // Older pages loaded with "Load Older" sit in front of what the server rendered.
  const [older, setOlder] = useState<IdeaView[]>([]);
  const [hasMore, setHasMore] = useState(Boolean(truncated));
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [olderError, setOlderError] = useState<string | null>(null);
  const keepPosition = useRef<{ height: number; top: number } | null>(null);
  const base = useMemo(() => {
    const ids = new Set(ideas.map((idea) => idea.id));
    return [...older.filter((idea) => !ids.has(idea.id)), ...ideas];
  }, [older, ideas]);
  const [items, apply] = useOptimistic<ListIdea[], Op>(base, reducer);
  const [stubs, setStubs] = useState<Record<string, ListIdea>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sheet, setSheet] = useState<SheetState>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const scroller = useRef<HTMLDivElement>(null);
  const now = useNow();
  const isThread = threadSlug !== undefined;

  function belongsHere(idea: ListIdea): boolean {
    if (!isThread) return true;
    if ((idea.project?.slug ?? null) !== threadSlug) return false;
    return status === "all" || idea.status === status;
  }

  // Ideas that left this view stay as an Undo line until it times out.
  const rows = useMemo(() => {
    const list: { idea: ListIdea; stub: UndoInfo | null }[] = [];
    const seen = new Set<string>();
    for (const idea of items) {
      seen.add(idea.id);
      if (belongsHere(idea)) list.push({ idea, stub: null });
      else if (idea.undo) list.push({ idea, stub: idea.undo });
      else if (stubs[idea.id]?.undo) list.push({ idea, stub: stubs[idea.id].undo! });
    }
    for (const stub of Object.values(stubs)) {
      if (!seen.has(stub.id) && stub.undo) list.push({ idea: stub, stub: stub.undo });
    }
    if (isThread) list.sort((a, b) => a.idea.createdAt.localeCompare(b.idea.createdAt));
    return list;
    // belongsHere only reads props listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, stubs, threadSlug, status, isThread]);

  // Chat behavior: start at the newest idea, follow new ones, and stay pinned to the bottom
  // when the area shrinks (a phone keyboard opening) as long as the reader was at the bottom.
  const lastId = items.at(-1)?.id;
  const pinned = useRef(true);
  const mounted = useRef(false);
  const [showJump, setShowJump] = useState(false);
  useEffect(() => {
    const element = scroller.current;
    if (!isThread || !element) return;
    element.scrollTo({ top: element.scrollHeight, behavior: mounted.current ? "smooth" : "instant" });
    mounted.current = true;
  }, [lastId, isThread]);

  useEffect(() => {
    const element = scroller.current;
    if (!isThread || !element) return;
    const onScroll = () => {
      const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
      pinned.current = distance < 80;
      setShowJump(distance > 600);
    };
    const observer = new ResizeObserver(() => {
      if (pinned.current) element.scrollTop = element.scrollHeight;
    });
    element.addEventListener("scroll", onScroll, { passive: true });
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [isThread]);

  // Prepending older ideas would push the view down; restore the reader's place.
  useLayoutEffect(() => {
    const element = scroller.current, saved = keepPosition.current;
    if (!element || !saved) return;
    element.scrollTop = saved.top + (element.scrollHeight - saved.height);
    keepPosition.current = null;
  }, [older]);

  async function loadOlder() {
    const element = scroller.current;
    const oldest = base[0]?.createdAt;
    if (!element || !oldest || loadingOlder) return;
    setLoadingOlder(true);
    setOlderError(null);
    const result = await olderIdeasAction(threadSlug ?? null, status, oldest);
    setLoadingOlder(false);
    if (!result.ok) {
      setOlderError(result.error);
      return;
    }
    keepPosition.current = { height: element.scrollHeight, top: element.scrollTop };
    setOlder((current) => [...result.data, ...current]);
    setHasMore(result.data.length === OLDER_PAGE_SIZE);
  }

  function report(id: string, result: ActionResult<unknown>): boolean {
    setErrors((current) => {
      const next = { ...current };
      if (result.ok) delete next[id];
      else next[id] = result.error;
      return next;
    });
    return result.ok;
  }

  function dismissStub(id: string) {
    setStubs((current) => {
      if (!current[id]) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  /** Optimistically changes an idea, runs the action, and keeps an Undo line when it leaves the view. */
  function change(idea: ListIdea, patch: Partial<ListIdea>, undo: UndoInfo | undefined, action: () => Promise<ActionResult<unknown>>) {
    const next = { ...idea, ...patch, undo };
    const leaves = isThread && !belongsHere(next);
    const present = items.some((item) => item.id === idea.id);
    const shown = leaves ? next : { ...next, undo: undefined };
    startTransition(async () => {
      // Patch in place when the idea is listed, so ranked lists such as search keep their order.
      apply(present ? { type: "patch", id: idea.id, patch: shown } : { type: "upsert", idea: shown });
      const result = await action();
      if (report(idea.id, result) && leaves && undo) {
        setStubs((current) => ({ ...current, [idea.id]: next }));
        setTimeout(() => dismissStub(idea.id), 8000);
      }
    });
  }

  function setStatus(idea: ListIdea, status: IdeaStatus) {
    haptic("confirm");
    const label = status === "done" ? "Marked done" : status === "dropped" ? "Dropped" : "Reopened";
    change(
      idea,
      { status, closedAt: status === "open" ? null : new Date().toISOString() },
      { label, status: idea.status },
      () => setStatusAction(idea.id, status),
    );
  }

  function move(idea: ListIdea, slug: string) {
    const target = slug === INBOX_SLUG ? null : (projects.find((p) => p.slug === slug) ?? null);
    change(
      idea,
      { project: target ? { slug: target.slug, name: target.name } : null },
      { label: `Moved to ${target ? `/${target.slug}` : "Inbox"}`, projectSlug: idea.project?.slug ?? INBOX_SLUG },
      () => moveIdeaAction(idea.id, slug),
    );
  }

  function undo(idea: ListIdea, info: UndoInfo) {
    haptic("confirm");
    dismissStub(idea.id);
    if (info.status) {
      change(idea, { status: info.status, closedAt: info.status === "open" ? null : idea.closedAt }, undefined, () =>
        setStatusAction(idea.id, info.status!),
      );
    } else if (info.projectSlug) {
      const original = info.projectSlug === INBOX_SLUG ? null : projects.find((p) => p.slug === info.projectSlug);
      change(idea, { project: original ? { slug: original.slug, name: original.name } : null }, undefined, () =>
        moveIdeaAction(idea.id, info.projectSlug!),
      );
    }
  }

  function edit(idea: ListIdea, body: string) {
    change(idea, { body }, undefined, () => editIdeaAction(idea.id, body));
  }

  function remove(id: string) {
    haptic("heavy");
    startTransition(async () => {
      apply({ type: "remove", id });
      report(id, await deleteIdeaAction(id));
    });
  }

  async function capture(text: string): Promise<ActionResult<IdeaView>> {
    const parsed = parseCapture(text);
    const slug = parsed.slug === INBOX_SLUG ? null : (parsed.slug ?? threadSlug ?? null);
    const project = slug ? projects.find((p) => p.slug === slug) : undefined;
    const landsHere = slug === (threadSlug ?? null) && (status === "open" || status === "all");
    // The client picks the id, so the optimistic bubble and the saved idea are the same element.
    const id = uuid();
    let result: ActionResult<IdeaView> = { ok: false, error: "Not sent." };
    await new Promise<void>((resolve) =>
      startTransition(async () => {
        if (landsHere) {
          const now = new Date().toISOString();
          apply({
            type: "upsert",
            idea: {
              id,
              body: parsed.body,
              status: "open",
              source: "web",
              createdAt: now,
              updatedAt: now,
              closedAt: null,
              project: project ? { slug: project.slug, name: project.name } : null,
              pending: true,
            },
          });
        }
        result = await captureAction(text, threadSlug ?? null, id);
        resolve();
      }),
    );
    return result;
  }

  const selected = sheet ? (items.find((i) => i.id === sheet.id) ?? stubs[sheet.id]) : undefined;
  const deleting = confirmDelete ? items.find((i) => i.id === confirmDelete) : undefined;

  return (
    <>
      <div className="relative flex min-h-0 flex-1 flex-col">
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className={cn("mx-auto flex w-full max-w-4xl flex-col gap-1.5 px-3 py-4 sm:px-6", isThread && "min-h-full justify-end")}>
          {isThread && hasMore && (
            <div className="flex flex-col items-center gap-1 py-2">
              <Button
                variant="tonal"
                size="sm"
                onClick={() => void loadOlder()}
                disabled={loadingOlder}
                icon={loadingOlder ? <LoadingIndicator size={18} label="Loading older ideas" /> : undefined}
              >
                Load Older
              </Button>
              {olderError && <span className="text-xs text-error">{olderError}</span>}
            </div>
          )}
          {rows.length === 0 ? (
            <div className="my-auto">{empty}</div>
          ) : (
            rows.map(({ idea, stub }, index) => {
              const day = isThread ? dayOf(idea.createdAt, now) : null;
              const previous = index > 0 ? rows[index - 1].idea : null;
              const newDay = day && (!previous || dayOf(previous.createdAt, now).key !== day.key);
              return (
                <Fragment key={idea.id}>
                  {newDay && (
                    <div className="sticky top-1 z-10 flex justify-center py-2">
                      <span className="rounded-full bg-raised/90 px-3 py-1 text-xs font-medium text-muted backdrop-blur" suppressHydrationWarning>
                        {day.label}
                      </span>
                    </div>
                  )}
                  {stub ? (
                    <UndoRow label={stub.label} onUndo={() => undo(idea, stub)} />
                  ) : (
                    <Bubble
                      idea={idea}
                      isThread={isThread}
                      highlight={highlight}
                      showProject={!isThread || (idea.project?.slug ?? null) !== threadSlug}
                      error={errors[idea.id]}
                      onOpen={(mode) => setSheet({ id: idea.id, mode })}
                      onToggleDone={() => setStatus(idea, idea.status === "open" ? "done" : "open")}
                    />
                  )}
                </Fragment>
              );
            })
          )}
        </div>
      </div>

      {showJump && (
        <IconButton
          label="Jump to latest"
          onClick={() => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" })}
          className="animate-rise absolute right-4 bottom-3 z-10 bg-raised-2 text-text shadow-lg shadow-black hover:bg-raised-2"
        >
          <ArrowDown className="size-5" />
        </IconButton>
      )}
      </div>

      {composerLabel !== undefined && (
        <Composer projects={projects} threadSlug={threadSlug ?? null} threadLabel={composerLabel} onCapture={capture} />
      )}

      <Sheet open={selected !== undefined} onClose={() => setSheet(null)} title={sheetTitle(sheet)} label="Idea actions" width="sm">
        {selected && sheet?.mode === "menu" && (
          <IdeaMenu
            idea={selected}
            onClose={() => setSheet(null)}
            onStatus={(next) => setStatus(selected, next)}
            onEdit={() => setSheet({ id: selected.id, mode: "edit" })}
            onMove={() => setSheet({ id: selected.id, mode: "move" })}
            onDelete={() => setConfirmDelete(selected.id)}
          />
        )}
        {selected && sheet?.mode === "edit" && (
          <EditForm
            initial={selected.body}
            onCancel={() => setSheet(null)}
            onSave={(body) => {
              setSheet(null);
              if (body.trim() !== selected.body) edit(selected, body);
            }}
          />
        )}
        {selected && sheet?.mode === "move" && (
          <ProjectPicker
            projects={projects}
            current={selected.project?.slug ?? INBOX_SLUG}
            onPick={(slug) => {
              setSheet(null);
              if (slug !== (selected.project?.slug ?? INBOX_SLUG)) move(selected, slug);
            }}
          />
        )}
      </Sheet>

      <ConfirmDialog
        open={deleting !== undefined}
        title="Delete Idea?"
        message="It is removed for good. This can't be undone. Mark it done or dropped to keep a record instead."
        confirmLabel="Delete"
        onConfirm={() => deleting && remove(deleting.id)}
        onClose={() => setConfirmDelete(null)}
      />
    </>
  );
}

/** How far a bubble must be dragged before letting go marks it done (or reopens it). */
const SWIPE_THRESHOLD = 72;

/** randomUUID only exists on HTTPS and localhost; getRandomValues also works on a LAN address. */
function uuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function sheetTitle(sheet: SheetState): string | undefined {
  if (sheet?.mode === "edit") return "Edit Idea";
  if (sheet?.mode === "move") return "Move To";
  return undefined;
}

function UndoRow({ label, onUndo }: { label: string; onUndo: () => void }) {
  return (
    <div className="animate-rise flex justify-center py-1">
      <div className="flex items-center gap-1 rounded-full bg-row py-1 pr-1 pl-4 text-sm text-muted">
        {label}
        <Button variant="text" size="sm" onClick={onUndo}>
          Undo
        </Button>
      </div>
    </div>
  );
}

function Bubble({
  idea,
  isThread,
  highlight,
  showProject,
  error,
  onOpen,
  onToggleDone,
}: {
  idea: ListIdea;
  isThread: boolean;
  highlight?: string;
  showProject: boolean;
  error?: string;
  onOpen: (mode: "menu" | "edit") => void;
  onToggleDone: () => void;
}) {
  const agent = idea.source === "mcp";
  const closed = idea.status !== "open";
  const card = useRef<HTMLElement>(null);
  const hint = useRef<HTMLSpanElement>(null);
  const swipe = useRef<{ x: number; y: number; dx: number; active: boolean; armed: boolean } | null>(null);
  const swallowClick = useRef(false);
  // Own ideas sit on the right and swipe left; agent ideas sit on the left and swipe right.
  const direction = agent ? 1 : -1;

  function paint(dx: number, settle: boolean) {
    const element = card.current;
    const badge = hint.current;
    if (!element || !badge) return;
    element.style.transition = settle ? "transform var(--spring-duration) var(--spring)" : "none";
    element.style.transform = dx ? "translateX(" + dx + "px)" : "";
    const progress = Math.min(Math.abs(dx) / SWIPE_THRESHOLD, 1);
    badge.style.opacity = String(progress);
    badge.style.transform = "translateY(-50%) scale(" + (0.6 + progress * 0.4) + ")";
  }

  function onPointerDown(event: React.PointerEvent) {
    if (event.pointerType !== "touch" || idea.pending) return;
    swipe.current = { x: event.clientX, y: event.clientY, dx: 0, active: false, armed: false };
  }

  function onPointerMove(event: React.PointerEvent) {
    const state = swipe.current;
    if (!state) return;
    const dx = event.clientX - state.x;
    const dy = event.clientY - state.y;
    if (!state.active) {
      if (Math.abs(dy) > 10) swipe.current = null;
      else if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.4 && Math.sign(dx) === direction) {
        state.active = true;
        card.current?.setPointerCapture(event.pointerId);
      }
      return;
    }
    // Follow the finger, with resistance past the threshold.
    const travel = Math.max(dx * direction, 0);
    const eased = travel > SWIPE_THRESHOLD ? SWIPE_THRESHOLD + (travel - SWIPE_THRESHOLD) * 0.3 : travel;
    state.dx = eased * direction;
    const armed = eased >= SWIPE_THRESHOLD;
    if (armed !== state.armed) {
      state.armed = armed;
      if (armed) haptic("tick");
    }
    paint(state.dx, false);
  }

  function endSwipe(commit: boolean) {
    const state = swipe.current;
    swipe.current = null;
    if (!state?.active) return;
    swallowClick.current = true;
    paint(0, true);
    if (commit && state.armed) onToggleDone();
  }

  function onClick(event: React.MouseEvent) {
    if (swallowClick.current) {
      swallowClick.current = false;
      return;
    }
    // Touch screens have no hover toolbar: a tap opens the actions instead.
    const touch = window.matchMedia("(hover: none)").matches;
    if (!touch || idea.pending || (event.target as HTMLElement).closest("a")) return;
    onOpen("menu");
  }

  return (
    <div className={cn("group flex flex-col", agent ? "items-start" : "items-end")}>
      <div className={cn("relative flex max-w-[min(88%,40rem)] items-center gap-2", agent ? "flex-row" : "flex-row-reverse")}>
        <span
          ref={hint}
          aria-hidden
          className={cn(
            "pointer-events-none absolute top-1/2 flex size-10 items-center justify-center rounded-full bg-primary-container text-on-primary-container opacity-0",
            agent ? "-left-1" : "-right-1",
          )}
          style={{ transform: "translateY(-50%) scale(0.6)" }}
        >
          {closed ? <RotateCcw className="size-5" /> : <Check className="size-5" />}
        </span>
        <article
          ref={card}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => endSwipe(true)}
          onPointerCancel={() => endSwipe(false)}
          onClick={onClick}
          onDoubleClick={() => !idea.pending && onOpen("edit")}
          onContextMenu={(event) => {
            if (idea.pending) return;
            event.preventDefault();
            onOpen("menu");
          }}
          className={cn(
            "press-touch relative min-w-0 touch-pan-y rounded-[22px] px-4 py-2.5 transition-colors",
            idea.pending && "animate-rise",
            agent ? "rounded-bl-md" : "rounded-br-md",
            closed
              ? "bg-row text-muted"
              : agent
                ? "bg-raised-2 text-text"
                : "bg-primary-container text-on-primary-container",
            idea.pending && "opacity-70",
          )}
        >
          {agent && (
            <div className="mb-0.5 flex items-center gap-1 text-xs font-medium text-tertiary">
              <Bot className="size-3.5" /> Agent
            </div>
          )}
          <p className={cn("text-[15px] leading-relaxed break-words whitespace-pre-wrap", idea.status === "dropped" && "line-through decoration-faint")}>
            <IdeaText text={idea.body} highlight={highlight} />
          </p>
          <footer className="mt-1 flex flex-wrap items-center justify-end gap-x-2 gap-y-1 text-[11px] opacity-75">
            {showProject && (
              <Link href={idea.project ? `/p/${idea.project.slug}` : "/inbox"} className="font-mono hover:underline">
                {idea.project ? `/${idea.project.slug}` : "Inbox"}
              </Link>
            )}
            {idea.source === "api" && <span>API</span>}
            {idea.status === "done" && (
              <span className="flex items-center gap-0.5 text-primary">
                <CircleCheck className="size-3" /> Done
              </span>
            )}
            {idea.status === "dropped" && (
              <span className="flex items-center gap-0.5">
                <CircleSlash className="size-3" /> Dropped
              </span>
            )}
            {idea.pending ? <span>Sending</span> : <RelativeTime iso={idea.createdAt} mode={isThread ? "clock" : "relative"} />}
          </footer>
        </article>

        {!idea.pending && (
          <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:hidden">
            <IconButton label={closed ? "Reopen" : "Mark done"} size="sm" onClick={onToggleDone}>
              {closed ? <RotateCcw className="size-4" /> : <Check className="size-4" />}
            </IconButton>
            <IconButton label="More actions" size="sm" onClick={() => onOpen("menu")}>
              <Ellipsis className="size-4" />
            </IconButton>
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-1 px-2 text-xs text-error">
          {error}
        </p>
      )}
    </div>
  );
}

function IdeaText({ text, highlight }: { text: string; highlight?: string }) {
  return linkify(text).map((part, index) =>
    part.kind === "link" ? (
      <a key={index} href={part.href} target="_blank" rel="noreferrer" className="underline decoration-1 underline-offset-2 hover:opacity-80">
        {part.value}
      </a>
    ) : highlight ? (
      <Fragment key={index}>
        {highlightParts(part.value, highlight).map((piece, i) =>
          piece.match ? (
            <mark key={i} className="rounded-[4px] bg-tertiary-container px-0.5 text-on-tertiary-container">
              {piece.text}
            </mark>
          ) : (
            <Fragment key={i}>{piece.text}</Fragment>
          ),
        )}
      </Fragment>
    ) : (
      <Fragment key={index}>{part.value}</Fragment>
    ),
  );
}

function IdeaMenu({
  idea,
  onClose,
  onStatus,
  onEdit,
  onMove,
  onDelete,
}: {
  idea: ListIdea;
  onClose: () => void;
  onStatus: (status: IdeaStatus) => void;
  onEdit: () => void;
  onMove: () => void;
  onDelete: () => void;
}) {
  const [copied, setCopied] = useState<"done" | "failed" | null>(null);
  const run = (action: () => void) => {
    onClose();
    action();
  };

  return (
    <div className="pb-3">
      <p className="mx-6 mt-4 mb-3 line-clamp-3 text-sm text-muted md:mt-6">{idea.body}</p>
      {idea.status === "open" ? (
        <SheetItem icon={<Check className="size-5" />} onClick={() => run(() => onStatus("done"))}>
          Mark Done
        </SheetItem>
      ) : (
        <SheetItem icon={<RotateCcw className="size-5" />} onClick={() => run(() => onStatus("open"))}>
          Reopen
        </SheetItem>
      )}
      {idea.status !== "dropped" && (
        <SheetItem icon={<CircleSlash className="size-5" />} onClick={() => run(() => onStatus("dropped"))}>
          Drop
        </SheetItem>
      )}
      <SheetItem icon={<Pencil className="size-5" />} onClick={onEdit}>
        Edit
      </SheetItem>
      <SheetItem icon={<CornerUpRight className="size-5" />} onClick={onMove} hint={idea.project ? `/${idea.project.slug}` : "Inbox"}>
        Move To
      </SheetItem>
      <SheetItem
        icon={<Copy className="size-5" />}
        onClick={() =>
          copyText(idea.body).then((ok) => {
            setCopied(ok ? "done" : "failed");
            if (ok) setTimeout(onClose, 500);
          })
        }
      >
        {copied === "done" ? "Copied" : copied === "failed" ? "Couldn't Copy" : "Copy Text"}
      </SheetItem>
      <SheetItem icon={<Trash2 className="size-5" />} tone="danger" onClick={() => run(onDelete)}>
        Delete
      </SheetItem>
    </div>
  );
}

function EditForm({ initial, onSave, onCancel }: { initial: string; onSave: (body: string) => void; onCancel: () => void }) {
  const [body, setBody] = useState(initial);
  return (
    <form
      className="px-6 pb-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (body.trim()) onSave(body);
      }}
    >
      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            if (body.trim()) onSave(body);
          }
        }}
        autoFocus
        rows={4}
        aria-label="Idea text"
        className="auto-grow max-h-[50dvh] min-h-28 w-full resize-none rounded-[16px] bg-raised-2 px-4 py-3 text-base md:text-[15px] leading-relaxed outline-none focus:ring-2 focus:ring-primary"
      />
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="text" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!body.trim()}>
          Save
        </Button>
      </div>
    </form>
  );
}
