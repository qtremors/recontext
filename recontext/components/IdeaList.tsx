"use client";

import { useEffect, useRef } from "react";
import { IdeaItem } from "@/components/IdeaItem";
import type { ProjectOption } from "@/lib/data";
import type { IdeaView } from "@/lib/services/ideas";

type IdeaListProps = {
  /** Oldest first, so the newest sits next to the composer. */
  ideas: IdeaView[];
  projects: ProjectOption[];
  /** Slug of the thread being shown; null for the Inbox, undefined for mixed views like search. */
  threadSlug?: string | null;
  truncated?: boolean;
  emptyText: string;
  /** Chat threads stick to the bottom; search results read top-down. */
  stickToBottom?: boolean;
};

export function IdeaList({ ideas, projects, threadSlug, truncated, emptyText, stickToBottom = true }: IdeaListProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const lastId = ideas.at(-1)?.id;

  useEffect(() => {
    const element = scroller.current;
    if (stickToBottom && element) element.scrollTop = element.scrollHeight;
  }, [lastId, stickToBottom]);

  return (
    <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-end gap-2 px-3 py-4 sm:px-6">
        {truncated && <p className="py-2 text-center text-xs text-muted">Showing the latest {ideas.length}.</p>}
        {ideas.length === 0 ? (
          <p className="my-auto py-16 text-center text-muted">{emptyText}</p>
        ) : (
          ideas.map((idea) => (
            <IdeaItem
              key={idea.id}
              idea={idea}
              projects={projects}
              showProject={threadSlug === undefined || (idea.project?.slug ?? null) !== threadSlug}
            />
          ))
        )}
      </div>
    </div>
  );
}
