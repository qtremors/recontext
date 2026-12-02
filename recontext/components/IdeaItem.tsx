"use client";

import { Check, Copy, CornerUpRight, Ellipsis, Pencil, RotateCcw, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  deleteIdeaAction,
  editIdeaAction,
  moveIdeaAction,
  setStatusAction,
  type ActionResult,
} from "@/app/actions";
import { RelativeTime } from "@/components/RelativeTime";
import { INBOX_SLUG, linkify } from "@/lib/capture";
import { cn } from "@/lib/cn";
import type { ProjectOption } from "@/lib/data";
import type { IdeaView } from "@/lib/services/ideas";

type Mode = "view" | "edit" | "move";

const SOURCE_LABEL: Record<IdeaView["source"], string | null> = { web: null, api: "API", mcp: "Agent" };

export function IdeaItem({ idea, projects, showProject }: { idea: IdeaView; projects: ProjectOption[]; showProject: boolean }) {
  const [mode, setMode] = useState<Mode>("view");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const closed = idea.status !== "open";

  function run(action: () => Promise<ActionResult<unknown>>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.ok) after?.();
      else setError(result.error);
    });
  }

  return (
    <article
      className={cn(
        "group relative rounded-2xl border border-border bg-surface px-4 py-3 shadow-sm transition-opacity",
        pending && "opacity-60",
        closed && mode === "view" && "bg-surface/60",
      )}
    >
      {mode === "edit" ? (
        <EditForm
          initial={idea.body}
          pending={pending}
          onCancel={() => setMode("view")}
          onSave={(body) => run(() => editIdeaAction(idea.id, body), () => setMode("view"))}
        />
      ) : (
        <p className={cn("break-words whitespace-pre-wrap", closed && "text-muted", idea.status === "dropped" && "line-through")}>
          <IdeaText text={idea.body} />
        </p>
      )}

      {mode === "move" && (
        <MoveForm
          projects={projects}
          current={idea.project?.slug ?? INBOX_SLUG}
          pending={pending}
          onCancel={() => setMode("view")}
          onMove={(slug) => run(() => moveIdeaAction(idea.id, slug), () => setMode("view"))}
        />
      )}

      <footer className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        {showProject && (
          <Link
            href={idea.project ? `/p/${idea.project.slug}` : "/inbox"}
            className="rounded-full bg-surface-2 px-2 py-0.5 hover:text-text"
          >
            {idea.project ? `/${idea.project.slug}` : "Inbox"}
          </Link>
        )}
        <RelativeTime iso={idea.createdAt} />
        {SOURCE_LABEL[idea.source] && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-accent">{SOURCE_LABEL[idea.source]}</span>}
        {idea.status === "done" && <span className="rounded-full bg-done-soft px-2 py-0.5 text-done">Done</span>}
        {idea.status === "dropped" && <span className="rounded-full bg-surface-2 px-2 py-0.5">Dropped</span>}

        {mode === "view" && (
          <div className="ml-auto flex items-center gap-1">
            {closed ? (
              <IconButton label="Reopen" onClick={() => run(() => setStatusAction(idea.id, "open"))}>
                <RotateCcw className="size-4" />
              </IconButton>
            ) : (
              <IconButton label="Mark done" onClick={() => run(() => setStatusAction(idea.id, "done"))} tone="done">
                <Check className="size-4" />
              </IconButton>
            )}
            <IdeaMenu
              closed={closed}
              onDrop={() => run(() => setStatusAction(idea.id, "dropped"))}
              onEdit={() => setMode("edit")}
              onMove={() => setMode("move")}
              onCopy={() => navigator.clipboard.writeText(idea.body).catch(() => setError("Copy failed."))}
              onDelete={() => {
                if (window.confirm("Delete this idea? This can't be undone.")) run(() => deleteIdeaAction(idea.id));
              }}
            />
          </div>
        )}
      </footer>

      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </article>
  );
}

function IdeaText({ text }: { text: string }) {
  return linkify(text).map((part, index) =>
    part.kind === "link" ? (
      <a key={index} href={part.href} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-2">
        {part.value}
      </a>
    ) : (
      <span key={index}>{part.value}</span>
    ),
  );
}

function IconButton({
  label,
  onClick,
  tone,
  children,
}: {
  label: string;
  onClick: () => void;
  tone?: "done";
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn("rounded-full p-1.5 text-muted hover:bg-surface-2", tone === "done" && "hover:bg-done-soft hover:text-done")}
    >
      {children}
    </button>
  );
}

function IdeaMenu({
  closed,
  onDrop,
  onEdit,
  onMove,
  onCopy,
  onDelete,
}: {
  closed: boolean;
  onDrop: () => void;
  onEdit: () => void;
  onMove: () => void;
  onCopy: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function pick(action: () => void) {
    setOpen(false);
    action();
  }

  return (
    <div ref={root} className="relative">
      <IconButton label="More actions" onClick={() => setOpen((value) => !value)}>
        <Ellipsis className="size-4" />
      </IconButton>
      {open && (
        <div
          role="menu"
          className="absolute right-0 bottom-full z-10 mb-1 w-44 overflow-hidden rounded-2xl border border-border bg-surface py-1 text-sm text-text shadow-lg"
        >
          <MenuItem icon={<Pencil className="size-4" />} onClick={() => pick(onEdit)}>
            Edit
          </MenuItem>
          <MenuItem icon={<CornerUpRight className="size-4" />} onClick={() => pick(onMove)}>
            Move To…
          </MenuItem>
          <MenuItem icon={<Copy className="size-4" />} onClick={() => pick(onCopy)}>
            Copy Text
          </MenuItem>
          {!closed && (
            <MenuItem icon={<X className="size-4" />} onClick={() => pick(onDrop)}>
              Drop
            </MenuItem>
          )}
          <MenuItem icon={<Trash2 className="size-4" />} onClick={() => pick(onDelete)} danger>
            Delete
          </MenuItem>
        </div>
      )}
    </div>
  );
}

function MenuItem({
  icon,
  onClick,
  danger,
  children,
}: {
  icon: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn("flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-surface-2", danger && "text-danger")}
    >
      {icon}
      {children}
    </button>
  );
}

function EditForm({
  initial,
  pending,
  onSave,
  onCancel,
}: {
  initial: string;
  pending: boolean;
  onSave: (body: string) => void;
  onCancel: () => void;
}) {
  const [body, setBody] = useState(initial);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave(body);
      }}
    >
      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onCancel();
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) onSave(body);
        }}
        autoFocus
        rows={3}
        aria-label="Idea text"
        className="auto-grow max-h-80 min-h-20 w-full resize-none rounded-2xl border border-border bg-bg px-3 py-2 outline-none focus:border-accent"
      />
      <div className="mt-2 flex justify-end gap-2">
        <SmallButton onClick={onCancel}>Cancel</SmallButton>
        <SmallButton type="submit" primary disabled={pending || !body.trim()}>
          Save
        </SmallButton>
      </div>
    </form>
  );
}

function MoveForm({
  projects,
  current,
  pending,
  onMove,
  onCancel,
}: {
  projects: ProjectOption[];
  current: string;
  pending: boolean;
  onMove: (slug: string) => void;
  onCancel: () => void;
}) {
  const [target, setTarget] = useState(current);
  return (
    <form
      className="mt-3 flex flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onMove(target);
      }}
    >
      <select
        value={target}
        onChange={(event) => setTarget(event.target.value)}
        aria-label="Move to"
        className="min-w-0 flex-1 rounded-2xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
      >
        <option value={INBOX_SLUG}>Inbox</option>
        {[...projects]
          .sort((a, b) => a.slug.localeCompare(b.slug))
          .map((p) => (
            <option key={p.slug} value={p.slug}>
              /{p.slug}
            </option>
          ))}
      </select>
      <SmallButton onClick={onCancel}>Cancel</SmallButton>
      <SmallButton type="submit" primary disabled={pending || target === current}>
        Move
      </SmallButton>
    </form>
  );
}

function SmallButton({
  type = "button",
  primary,
  disabled,
  onClick,
  children,
}: {
  type?: "button" | "submit";
  primary?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "rounded-full px-4 py-1.5 text-sm font-medium disabled:opacity-50",
        primary ? "bg-accent text-accent-fg" : "text-muted hover:bg-surface-2",
      )}
    >
      {children}
    </button>
  );
}
