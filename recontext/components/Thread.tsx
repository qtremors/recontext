import { Archive, ExternalLink, Lock, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Composer } from "@/components/Composer";
import { GithubIcon } from "@/components/icons";
import { IdeaList } from "@/components/IdeaList";
import { cn } from "@/lib/cn";
import { getProjectOptions } from "@/lib/data";
import type { Project } from "@/lib/db/schema";
import { listIdeas, statusCounts, type StatusFilter } from "@/lib/services/ideas";

const PAGE_SIZE = 200;
const TABS: { value: StatusFilter; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "done", label: "Done" },
  { value: "dropped", label: "Dropped" },
  { value: "all", label: "All" },
];

type ThreadProps = {
  userId: string;
  /** Null renders the Inbox. */
  project: Project | null;
  status: StatusFilter;
};

export async function Thread({ userId, project, status }: ThreadProps) {
  const projectId = project?.id ?? null;
  const [ideas, counts, options] = await Promise.all([
    listIdeas(userId, { projectId, status, limit: PAGE_SIZE }),
    statusCounts(userId, projectId),
    getProjectOptions(userId),
  ]);
  const total = counts.open + counts.done + counts.dropped;
  const basePath = project ? `/p/${project.slug}` : "/inbox";
  const slug = project?.slug ?? null;

  return (
    <>
      <header className="border-b border-border bg-surface/80 px-4 pt-3 pb-0 pl-16 backdrop-blur md:pl-6">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-lg font-semibold">{project ? `/${project.slug}` : "Inbox"}</h1>
          {project?.isPrivate && <Lock className="size-4 shrink-0 text-muted" aria-label="Private repo" />}
          {project?.archived && <Badge icon={<Archive className="size-3" />}>Archived</Badge>}
          {project?.missing && <Badge icon={<TriangleAlert className="size-3" />}>Not On GitHub</Badge>}
          {project?.htmlUrl && (
            <a
              href={project.htmlUrl}
              target="_blank"
              rel="noreferrer"
              className="ml-auto flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm text-muted hover:bg-surface-2"
            >
              <GithubIcon className="size-4" />
              <span className="hidden sm:inline">{project.githubFullName}</span>
              <ExternalLink className="size-3" />
            </a>
          )}
        </div>
        <p className="mt-0.5 line-clamp-1 text-sm text-muted">
          {project ? project.description || project.name : "Ideas without a project. Move them when you know where they go."}
        </p>
        <nav className="mt-2 -mb-px flex gap-1 overflow-x-auto" aria-label="Filter by status">
          {TABS.map((tab) => {
            const count = tab.value === "all" ? total : counts[tab.value];
            const active = status === tab.value;
            return (
              <Link
                key={tab.value}
                href={tab.value === "open" ? basePath : `${basePath}?status=${tab.value}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "border-b-2 px-3 py-2 text-sm whitespace-nowrap",
                  active ? "border-accent font-medium text-accent" : "border-transparent text-muted hover:text-text",
                )}
              >
                {tab.label} <span className="tabular-nums opacity-70">{count}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      <IdeaList
        ideas={ideas.toReversed()}
        projects={options}
        threadSlug={slug}
        truncated={ideas.length === PAGE_SIZE}
        emptyText={emptyText(status, project !== null)}
      />

      <Composer projects={options} threadSlug={slug} threadLabel={project ? `/${project.slug}` : "Inbox"} />
    </>
  );
}

function emptyText(status: StatusFilter, inProject: boolean): string {
  if (status === "done") return "Nothing marked done yet.";
  if (status === "dropped") return "Nothing dropped.";
  if (status === "all") return "No ideas here yet.";
  return inProject ? "No open ideas. Type one below." : "Inbox zero. Type /project idea below.";
}

function Badge({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="flex shrink-0 items-center gap-1 rounded-full bg-warn-soft px-2 py-0.5 text-xs text-warn">
      {icon}
      {children}
    </span>
  );
}
