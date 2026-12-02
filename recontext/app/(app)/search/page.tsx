import { Search, SearchX } from "lucide-react";
import type { Metadata } from "next";
import { Feed } from "@/components/Feed";
import { TopBar } from "@/components/TopBar";
import { EmptyState } from "@/components/ui";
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
      <TopBar
        title="Search"
        subtitle={query ? `${ideas.length === 100 ? "100+" : ideas.length} ${ideas.length === 1 ? "result" : "results"}` : "Every project, open or closed"}
        below={
          <form action="/search" role="search" className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-faint" />
            <input
              type="search"
              name="q"
              defaultValue={query}
              autoFocus={!query}
              enterKeyHint="search"
              placeholder="Search ideas"
              aria-label="Search ideas"
              className="h-12 w-full rounded-full bg-row pr-5 pl-12 text-base md:text-[15px] outline-none placeholder:text-faint focus:ring-2 focus:ring-primary"
            />
          </form>
        }
      />
      <Feed
        key={query}
        ideas={ideas}
        projects={options}
        highlight={query}
        empty={
          query ? (
            <EmptyState icon={<SearchX className="size-9" />} title="No Matches" text={`Nothing matches "${query}".`} />
          ) : (
            <EmptyState icon={<Search className="size-9" />} title="Search Ideas" text="Words and parts of words both match." />
          )
        }
      />
    </>
  );
}
