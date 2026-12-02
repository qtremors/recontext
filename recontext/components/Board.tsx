"use client";

import { Bot, Check, Ellipsis, Play, Plus, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import {
  captureAction,
  deleteIdeaAction,
  editIdeaAction,
  moveIdeaAction,
  setStatusAction,
  type ActionResult,
} from "@/app/actions";
import { IdeaSheet, IdeaText, reducer, statusPatch, uuid, type ListIdea, type Op, type SheetState } from "@/components/ideaKit";
import { RelativeTime } from "@/components/RelativeTime";
import { IconButton, Switch } from "@/components/ui";
import { INBOX_SLUG, parseCapture } from "@/lib/capture";
import { cn } from "@/lib/cn";
import type { ProjectOption } from "@/lib/data";
import { haptic } from "@/lib/haptics";
import type { IdeaView } from "@/lib/services/ideas";
import { STATUS_LABEL, type IdeaStatus } from "@/lib/status";

const COLUMN_STYLE: Record<IdeaStatus, { dot: string; empty: string }> = {
  open: { dot: "bg-faint", empty: "Nothing waiting. Add an idea above." },
  in_progress: { dot: "bg-tertiary", empty: "Start an idea to see it here." },
  done: { dot: "bg-primary", empty: "Finished ideas land here." },
  dropped: { dot: "bg-line", empty: "Nothing dropped." },
};

/** Newest work first: open by creation, in progress by last change, closed by when they closed. */
function sortColumn(status: IdeaStatus, list: ListIdea[]): ListIdea[] {
  const key = (idea: ListIdea) =>
    status === "open" ? idea.createdAt : status === "in_progress" ? idea.updatedAt : (idea.closedAt ?? idea.updatedAt);
  return [...list].sort((a, b) => key(b).localeCompare(key(a)));
}

type BoardProps = {
  ideas: IdeaView[];
  projects: ProjectOption[];
  /** Thread slug (null for the Inbox), or undefined for the board across every project. */
  threadSlug?: string | null;
};

export function Board({ ideas, projects, threadSlug }: BoardProps) {
  const [items, apply] = useOptimistic<ListIdea[], Op>(ideas, reducer);
  const [, startTransition] = useTransition();
  const [sheet, setSheet] = useState<SheetState>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showDropped, setShowDropped] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<IdeaStatus | null>(null);
  const global = threadSlug === undefined;
  const strip = useRef<HTMLDivElement>(null);
  const columnRefs = useRef<Partial<Record<IdeaStatus, HTMLElement | null>>>({});
  const [current, setCurrent] = useState<IdeaStatus>("open");

  // A card moved to another project leaves this thread's board.
  const visible = useMemo(
    () => items.filter((idea) => global || (idea.project?.slug ?? null) === threadSlug),
    [items, global, threadSlug],
  );
  const columns = useMemo(() => {
    const statuses: IdeaStatus[] = showDropped ? ["open", "in_progress", "done", "dropped"] : ["open", "in_progress", "done"];
    return statuses.map((status) => ({ status, ideas: sortColumn(status, visible.filter((idea) => idea.status === status)) }));
  }, [visible, showDropped]);
  const droppedCount = visible.filter((idea) => idea.status === "dropped").length;
  const switcher: IdeaStatus[] = ["open", "in_progress", "done", "dropped"];
  const counts = useMemo(() => {
    const tally: Record<IdeaStatus, number> = { open: 0, in_progress: 0, done: 0, dropped: 0 };
    for (const idea of visible) tally[idea.status] += 1;
    return tally;
  }, [visible]);

  /** Scrolls a column into view; the Dropped segment first reveals its column. */
  function jumpTo(status: IdeaStatus) {
    const scroll = () => columnRefs.current[status]?.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
    if (status === "dropped" && !showDropped) {
      setShowDropped(true);
      // Wait for the column to render before scrolling to it.
      requestAnimationFrame(() => requestAnimationFrame(scroll));
    } else {
      scroll();
    }
  }

  function report(id: string, result: ActionResult<unknown>) {
    setErrors((current) => {
      const next = { ...current };
      if (result.ok) delete next[id];
      else next[id] = result.error;
      return next;
    });
  }

  function mutate(idea: ListIdea, op: Op, action: () => Promise<ActionResult<unknown>>) {
    startTransition(async () => {
      apply(op);
      report(idea.id, await action());
    });
  }

  function setStatus(idea: ListIdea, status: IdeaStatus) {
    if (idea.status === status) return;
    haptic("confirm");
    mutate(idea, { type: "patch", id: idea.id, patch: statusPatch(status) }, () => setStatusAction(idea.id, status));
  }

  function move(idea: ListIdea, slug: string) {
    const target = slug === INBOX_SLUG ? null : (projects.find((p) => p.slug === slug) ?? null);
    const project = target ? { slug: target.slug, name: target.name } : null;
    mutate(idea, { type: "patch", id: idea.id, patch: { project } }, () => moveIdeaAction(idea.id, slug));
  }

  function edit(idea: ListIdea, body: string) {
    mutate(idea, { type: "patch", id: idea.id, patch: { body } }, () => editIdeaAction(idea.id, body));
  }

  function remove(idea: ListIdea) {
    haptic("heavy");
    mutate(idea, { type: "remove", id: idea.id }, () => deleteIdeaAction(idea.id));
  }

  async function add(text: string): Promise<string | null> {
    const parsed = parseCapture(text);
    const slug = parsed.slug === INBOX_SLUG ? null : (parsed.slug ?? threadSlug ?? null);
    const project = slug ? projects.find((p) => p.slug === slug) : undefined;
    const id = uuid();
    const now = new Date().toISOString();
    let error: string | null = null;
    haptic("tick");
    await new Promise<void>((resolve) =>
      startTransition(async () => {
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
        const result = await captureAction(text, threadSlug ?? null, id);
        if (!result.ok) error = result.error;
        resolve();
      }),
    );
    return error;
  }

  const selected = sheet ? items.find((idea) => idea.id === sheet.id) : undefined;

  return (
    <>
      <div className="flex shrink-0 items-center gap-3 px-3 pb-3 sm:px-6">
        {/* Phones and tablets: one segment per column, Dropped included; follows the swipe position. */}
        <nav aria-label="Columns" className="flex min-w-0 flex-1 gap-0.5 lg:hidden">
          {switcher.map((status, index) => {
            const selected = current === status && (status !== "dropped" || showDropped);
            return (
              <button
                key={status}
                type="button"
                aria-current={selected ? "true" : undefined}
                onClick={() => jumpTo(status)}
                className={cn(
                  "press flex h-12 min-w-0 flex-1 flex-col items-center justify-center px-1 leading-tight transition-colors sm:h-11",
                  index === 0 ? "rounded-l-full rounded-r-md" : index === switcher.length - 1 ? "rounded-l-md rounded-r-full" : "rounded-md",
                  selected ? "bg-secondary-container text-on-secondary-container" : "bg-row text-muted",
                )}
              >
                <span className="max-w-full truncate text-[13px] font-medium">{STATUS_LABEL[status]}</span>
                <span className="text-[11px] tabular-nums opacity-70">{counts[status]}</span>
              </button>
            );
          })}
        </nav>
        <label className="ml-auto hidden shrink-0 items-center gap-2.5 text-sm text-muted lg:flex">
          Show Dropped
          {droppedCount > 0 && <span className="tabular-nums text-faint">{droppedCount}</span>}
          <Switch checked={showDropped} onChange={setShowDropped} label="Show dropped ideas" />
        </label>
      </div>

      <div
        ref={strip}
        onScroll={() => {
          // The column whose left edge is nearest the strip's left edge is the one in view.
          const element = strip.current;
          if (!element) return;
          let nearest: IdeaStatus = current;
          let distance = Infinity;
          for (const column of columns) {
            const node = columnRefs.current[column.status];
            if (!node) continue;
            const gap = Math.abs(node.offsetLeft - element.offsetLeft - element.scrollLeft - 12);
            if (gap < distance) {
              distance = gap;
              nearest = column.status;
            }
          }
          if (nearest !== current) setCurrent(nearest);
        }}
        className="flex min-h-0 flex-1 snap-x snap-mandatory scroll-px-3 gap-3 overflow-x-auto overscroll-x-contain px-3 pb-[max(1rem,env(safe-area-inset-bottom))] [scrollbar-width:none] sm:scroll-px-6 sm:px-6 lg:snap-none"
      >
        {columns.map((column) => (
          <section
            key={column.status}
            ref={(node) => {
              columnRefs.current[column.status] = node;
            }}
            aria-label={STATUS_LABEL[column.status]}
            onDragOver={(event) => {
              if (!dragging) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              if (dropTarget !== column.status) setDropTarget(column.status);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropTarget(null);
            }}
            onDrop={(event) => {
              event.preventDefault();
              const idea = items.find((item) => item.id === event.dataTransfer.getData("text/plain"));
              setDropTarget(null);
              setDragging(null);
              if (idea) setStatus(idea, column.status);
            }}
            className={cn(
              "flex min-h-0 w-[calc(100vw-2.5rem)] max-w-md shrink-0 snap-start flex-col rounded-[28px] bg-row transition-shadow sm:w-[22rem] lg:w-auto lg:max-w-none lg:min-w-64 lg:flex-1",
              dropTarget === column.status && "ring-2 ring-primary",
            )}
          >
            <header className="flex shrink-0 items-center gap-2.5 px-5 pt-4 pb-2">
              <span className={cn("size-2.5 rounded-full", COLUMN_STYLE[column.status].dot)} />
              <h2 className="font-semibold">{STATUS_LABEL[column.status]}</h2>
              <span className="rounded-full bg-raised-2 px-2 py-0.5 text-xs font-medium tabular-nums text-muted">{column.ideas.length}</span>
            </header>

            {column.status === "open" && <AddCard onAdd={add} global={global} />}

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-2 pt-1 pb-3">
              {column.ideas.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-faint">{COLUMN_STYLE[column.status].empty}</p>
              ) : (
                column.ideas.map((idea) => (
                  <Card
                    key={idea.id}
                    idea={idea}
                    showProject={global}
                    dragging={dragging === idea.id}
                    error={errors[idea.id]}
                    onDragStart={() => setDragging(idea.id)}
                    onDragEnd={() => {
                      setDragging(null);
                      setDropTarget(null);
                    }}
                    onOpen={(mode) => setSheet({ id: idea.id, mode })}
                    onStatus={(status) => setStatus(idea, status)}
                  />
                ))
              )}
            </div>
          </section>
        ))}
      </div>

      <IdeaSheet
        idea={selected}
        mode={sheet?.mode}
        projects={projects}
        onMode={(mode) => selected && setSheet({ id: selected.id, mode })}
        onClose={() => setSheet(null)}
        onStatus={(status) => selected && setStatus(selected, status)}
        onEdit={(body) => selected && edit(selected, body)}
        onMove={(slug) => selected && move(selected, slug)}
        onDelete={() => selected && remove(selected)}
      />
    </>
  );
}

function AddCard({ onAdd, global }: { onAdd: (text: string) => Promise<string | null>; global: boolean }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  async function submit() {
    const value = text.trim();
    if (!value) return;
    setText("");
    setError(null);
    const failed = await onAdd(value);
    if (failed) {
      setText(value);
      setError(failed);
    }
    field.current?.focus();
  }

  return (
    <form
      className="shrink-0 px-2 pb-1"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="flex items-end gap-1.5 rounded-[20px] bg-raised p-1.5 pl-3 focus-within:ring-2 focus-within:ring-primary">
        <textarea
          ref={field}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setError(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void submit();
            }
          }}
          rows={1}
          placeholder={global ? "Add an idea, or /project idea" : "Add an idea"}
          aria-label="Add an idea"
          enterKeyHint="send"
          className="auto-grow max-h-40 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-base leading-6 outline-none placeholder:text-faint md:text-sm"
        />
        <IconButton label="Add idea" tone="primary" size="sm" type="submit" disabled={!text.trim()}>
          <Plus className="size-4" />
        </IconButton>
      </div>
      {error && (
        <p role="alert" className="px-3 pt-1 text-xs text-error">
          {error}
        </p>
      )}
    </form>
  );
}

function Card({
  idea,
  showProject,
  dragging,
  error,
  onDragStart,
  onDragEnd,
  onOpen,
  onStatus,
}: {
  idea: ListIdea;
  showProject: boolean;
  dragging: boolean;
  error?: string;
  onDragStart: () => void;
  onDragEnd: () => void;
  onOpen: (mode: "menu" | "edit") => void;
  onStatus: (status: IdeaStatus) => void;
}) {
  const agent = idea.source === "mcp";
  const when = idea.status === "open" ? idea.createdAt : idea.status === "in_progress" ? idea.updatedAt : (idea.closedAt ?? idea.updatedAt);
  const quick =
    idea.status === "open"
      ? { label: "Start", icon: <Play className="size-4" />, next: "in_progress" as const }
      : idea.status === "in_progress"
        ? { label: "Mark done", icon: <Check className="size-4" />, next: "done" as const }
        : { label: "Reopen", icon: <RotateCcw className="size-4" />, next: "open" as const };

  return (
    <article
      draggable={!idea.pending}
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", idea.id);
        event.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      onClick={(event) => {
        if (idea.pending || (event.target as HTMLElement).closest("a, button")) return;
        onOpen("menu");
      }}
      onDoubleClick={() => !idea.pending && onOpen("edit")}
      className={cn(
        "press-touch group cursor-grab rounded-[20px] bg-raised p-3.5 transition-[opacity,background-color] hover:bg-raised-2 active:cursor-grabbing",
        idea.status === "in_progress" && "shadow-[inset_3px_0_0_var(--tertiary)]",
        idea.status === "dropped" && "text-muted",
        dragging && "opacity-40",
        idea.pending && "animate-rise opacity-70",
      )}
    >
      <p
        className={cn(
          "line-clamp-6 text-[15px] leading-relaxed break-words whitespace-pre-wrap",
          idea.status === "done" && "text-muted",
          idea.status === "dropped" && "line-through decoration-faint",
        )}
      >
        <IdeaText text={idea.body} />
      </p>
      <footer className="mt-2.5 flex items-center gap-2 text-[11px] text-faint">
        {showProject && (
          <Link
            href={idea.project ? `/p/${idea.project.slug}?view=board` : "/inbox?view=board"}
            className="truncate rounded-full bg-raised-2 px-2 py-0.5 font-mono text-muted hover:text-text"
          >
            {idea.project ? `/${idea.project.slug}` : "Inbox"}
          </Link>
        )}
        {agent && (
          <span className="flex items-center gap-0.5 text-tertiary">
            <Bot className="size-3" /> Agent
          </span>
        )}
        {idea.pending ? <span>Saving</span> : <RelativeTime iso={when} />}
        {!idea.pending && (
          <span className="ml-auto flex shrink-0 items-center gap-0.5">
            <IconButton label={quick.label} size="sm" onClick={() => onStatus(quick.next)} className="size-8 [@media(hover:none)]:size-10">
              {quick.icon}
            </IconButton>
            <IconButton label="More actions" size="sm" onClick={() => onOpen("menu")} className="size-8 [@media(hover:none)]:size-10">
              <Ellipsis className="size-4" />
            </IconButton>
          </span>
        )}
      </footer>
      {error && (
        <p role="alert" className="mt-1.5 text-xs text-error">
          {error}
        </p>
      )}
    </article>
  );
}
