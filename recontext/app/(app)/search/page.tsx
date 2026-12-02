import type { Metadata } from "next";
import { IdeaList } from "@/components/IdeaList";
import { getProjectOptions } from "@/lib/data";
import { listIdeas } from "@/lib/services/ideas";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [user, { q }] = await Promise.all([requireUser(), searchParams]);
  const query = (q ?? "").trim().slice(0, 200);
  const [ideas, options] = await Promise.all([
    query ? listIdeas(user.id, { projectId: "any", status: "all", query, limit: 100 }) : Promise.resolve([]),
    getProjectOptions(user.id),
  ]);

  return (
    <>
      <header className="border-b border-border bg-surface/80 px-4 py-3 pl-16 backdrop-blur md:pl-6">
        <form action="/search" role="search" className="mx-auto max-w-3xl">
          <input
            type="search"
            name="q"
            defaultValue={query}
            autoFocus={!query}
            placeholder="Search all ideas"
            aria-label="Search all ideas"
            className="w-full rounded-full border border-border bg-bg px-4 py-2 outline-none placeholder:text-muted focus:border-accent"
          />
        </form>
      </header>
      <IdeaList
        ideas={ideas}
        projects={options}
        stickToBottom={false}
        emptyText={query ? `Nothing matches "${query}".` : "Search every project, open or closed."}
      />
    </>
  );
}
