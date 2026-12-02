"use client";

import { Check, CircleDot, CircleSlash, Copy, CornerUpRight, Pencil, Play, RotateCcw, Trash2, Undo2 } from "lucide-react";
import { Fragment, useState } from "react";
import { ProjectPicker } from "@/components/ProjectPicker";
import { Button, ConfirmDialog, Sheet, SheetItem } from "@/components/ui";
import { highlightParts, INBOX_SLUG, linkify } from "@/lib/capture";
import { copyText } from "@/lib/clipboard";
import type { ProjectOption } from "@/lib/data";
import type { IdeaView } from "@/lib/services/ideas";
import type { IdeaStatus } from "@/lib/status";

// Pieces the list (Feed) and the kanban board share: optimistic list state, idea text,
// and the one sheet that holds every idea action.

/** What Undo puts back, and the line shown in the idea's place meanwhile. */
export type UndoInfo = { label: string; status?: IdeaStatus; projectSlug?: string };
export type ListIdea = IdeaView & { pending?: boolean; undo?: UndoInfo };

export type Op = { type: "upsert"; idea: ListIdea } | { type: "patch"; id: string; patch: Partial<ListIdea> } | { type: "remove"; id: string };

export function reducer(state: ListIdea[], op: Op): ListIdea[] {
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

/** The patch a status change makes, with closedAt following the status. */
export function statusPatch(status: IdeaStatus): Partial<ListIdea> {
  const closed = status === "done" || status === "dropped";
  return { status, closedAt: closed ? new Date().toISOString() : null, updatedAt: new Date().toISOString() };
}

export const STATUS_DONE_LABEL: Record<IdeaStatus, string> = {
  open: "Moved back to open",
  in_progress: "Started",
  done: "Marked done",
  dropped: "Dropped",
};

/** randomUUID only exists on HTTPS and localhost; getRandomValues also works on a LAN address. */
export function uuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Idea text with clickable links and, when searching, marked matches. */
export function IdeaText({ text, highlight }: { text: string; highlight?: string }) {
  return linkify(text).map((part, index) =>
    part.kind === "link" ? (
      <a
        key={index}
        href={part.href}
        target="_blank"
        rel="noreferrer"
        onClick={(event) => event.stopPropagation()}
        className="underline decoration-1 underline-offset-2 hover:opacity-80"
      >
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

export type SheetMode = "menu" | "edit" | "move";
export type SheetState = { id: string; mode: SheetMode } | null;

type IdeaSheetProps = {
  /** The idea the sheet is for; the sheet is closed while this is undefined. */
  idea: ListIdea | undefined;
  mode: SheetMode | undefined;
  projects: ProjectOption[];
  onMode: (mode: SheetMode) => void;
  onClose: () => void;
  onStatus: (status: IdeaStatus) => void;
  onEdit: (body: string) => void;
  onMove: (slug: string) => void;
  onDelete: () => void;
};

/** Every idea action in one sheet: status changes, edit, move, copy and delete (confirmed). */
export function IdeaSheet({ idea, mode, projects, onMode, onClose, onStatus, onEdit, onMove, onDelete }: IdeaSheetProps) {
  const [confirming, setConfirming] = useState(false);
  const title = mode === "edit" ? "Edit Idea" : mode === "move" ? "Move To" : undefined;

  return (
    <>
      <Sheet open={idea !== undefined} onClose={onClose} title={title} label="Idea actions" width="sm">
        {idea && mode === "menu" && (
          <IdeaMenu
            idea={idea}
            onClose={onClose}
            onStatus={onStatus}
            onEdit={() => onMode("edit")}
            onMove={() => onMode("move")}
            onDelete={() => {
              onClose();
              setConfirming(true);
            }}
          />
        )}
        {idea && mode === "edit" && (
          <EditForm
            initial={idea.body}
            onCancel={onClose}
            onSave={(body) => {
              onClose();
              if (body.trim() !== idea.body) onEdit(body);
            }}
          />
        )}
        {idea && mode === "move" && (
          <ProjectPicker
            projects={projects}
            current={idea.project?.slug ?? INBOX_SLUG}
            onPick={(slug) => {
              onClose();
              if (slug !== (idea.project?.slug ?? INBOX_SLUG)) onMove(slug);
            }}
          />
        )}
      </Sheet>

      <ConfirmDialog
        open={confirming}
        title="Delete Idea?"
        message="It is removed for good. This can't be undone. Mark it done or dropped to keep a record instead."
        confirmLabel="Delete"
        onConfirm={onDelete}
        onClose={() => setConfirming(false)}
      />
    </>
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
  const closed = idea.status === "done" || idea.status === "dropped";

  return (
    <div className="pb-3">
      <p className="mx-6 mt-4 mb-3 line-clamp-3 text-sm text-muted md:mt-6">{idea.body}</p>
      {idea.status === "open" && (
        <SheetItem icon={<Play className="size-5" />} onClick={() => run(() => onStatus("in_progress"))}>
          Start
        </SheetItem>
      )}
      {!closed && (
        <SheetItem icon={<Check className="size-5" />} onClick={() => run(() => onStatus("done"))}>
          Mark Done
        </SheetItem>
      )}
      {idea.status === "in_progress" && (
        <SheetItem icon={<Undo2 className="size-5" />} onClick={() => run(() => onStatus("open"))}>
          Back To Open
        </SheetItem>
      )}
      {closed && (
        <SheetItem icon={<RotateCcw className="size-5" />} onClick={() => run(() => onStatus("open"))}>
          Reopen
        </SheetItem>
      )}
      {closed && (
        <SheetItem icon={<CircleDot className="size-5" />} onClick={() => run(() => onStatus("in_progress"))}>
          Reopen As In Progress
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
      <SheetItem icon={<Trash2 className="size-5" />} tone="danger" onClick={onDelete}>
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
        className="auto-grow max-h-[50dvh] min-h-28 w-full resize-none rounded-[16px] bg-raised-2 px-4 py-3 text-base leading-relaxed outline-none focus:ring-2 focus:ring-primary md:text-[15px]"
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
