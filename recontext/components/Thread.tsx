import { Archive, Inbox, Lightbulb, Lock, TriangleAlert } from "lucide-react";
import { Board } from "@/components/Board";
import { Feed } from "@/components/Feed";
import { GithubIcon } from "@/components/icons";
import { TopBar } from "@/components/TopBar";
import { EmptyState, Segmented } from "@/components/ui";
import { ViewToggle, type ThreadView } from "@/components/ViewToggle";
import { getProjectOptions } from "@/lib/data";
import type { Project } from "@/lib/db/schema";
import { boardIdeas, listIdeas, statusCounts, type StatusFilter } from "@/lib/services/ideas";

const PAGE_SIZE = 200;
const TABS: { value: StatusFilter; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "done", label: "Done" },
  { value: "dropped", label: "Dropped" },
  { value: "all", label: "All" },
];

type ThreadProps = {
  userId: string;
  /** Null renders the Inbox. */
  project: Project | null;
  status: StatusFilter;
  view: ThreadView;
};

export async function Thread({ userId, project, status, view }: ThreadProps) {
  const projectId = project?.id ?? null;
  const board = view === "board";
  const [ideas, counts, options] = await Promise.all([
    board ? boardIdeas(userId, projectId) : listIdeas(userId, { projectId, status, limit: PAGE_SIZE }),
    statusCounts(userId, projectId),
    getProjectOptions(userId),
  ]);
  const active = counts.open + counts.in_progress;
  const total = active + counts.done + counts.dropped;
  const basePath = project ? `/p/${project.slug}` : "/inbox";
  const slug = project?.slug ?? null;

  return (
    <>
      <TopBar
        back={project ? "/projects" : undefined}
        titleOpensPalette
        title={project ? <span className="font-mono">/{project.slug}</span> : "Inbox"}
        subtitle={project ? project.description || project.githubFullName || project.name : "Ideas without a project"}
        badges={
          <>
            {project?.isPrivate && <Lock className="size-4 shrink-0 text-faint" aria-label="Private repo" />}
            {project?.archived && <Badge icon={<Archive className="size-3" />}>Archived</Badge>}
            {project?.missing && <Badge icon={<TriangleAlert className="size-3" />}>Not On GitHub</Badge>}
          </>
        }
        actions={
          <>
          <ViewToggle view={view} listHref={basePath} boardHref={`${basePath}?view=board`} />
          {project?.htmlUrl && (
            <a
              href={project.htmlUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open ${project.githubFullName} on GitHub`}
              title="Open on GitHub"
              className="press hidden size-11 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-text sm:flex"
            >
              <GithubIcon className="size-5" />
            </a>
          )}
          </>
        }
        below={
          !board && (
          <Segmented
            label="Filter by status"
            value={status}
            options={TABS.map((tab) => ({
              value: tab.value,
              label: tab.label,
              count: tab.value === "all" ? total : tab.value === "active" ? active : counts[tab.value as "done" | "dropped"],
              href: tab.value === "active" ? basePath : `${basePath}?status=${tab.value}`,
            }))}
          />
          )
        }
      />

      {board ? (
        <Board key={`${basePath}:board`} ideas={ideas} projects={options} threadSlug={slug} />
      ) : (
      <Feed
        key={`${basePath}:${status}`}
        ideas={ideas.toReversed()}
        projects={options}
        threadSlug={slug}
        status={status}
        truncated={ideas.length === PAGE_SIZE}
        composerLabel={project ? `/${project.slug}` : "Inbox"}
        empty={emptyState(status, project !== null)}
      />
      )}
    </>
  );
}

function emptyState(status: StatusFilter, inProject: boolean) {
  if (status === "done") return <EmptyState icon={<Lightbulb className="size-9" />} title="Nothing Done Yet" text="Ideas you mark done show up here." />;
  if (status === "dropped") return <EmptyState icon={<Lightbulb className="size-9" />} title="Nothing Dropped" />;
  if (inProject) {
    return (
      <EmptyState
        icon={<Lightbulb className="size-9" />}
        title={status === "all" ? "No Ideas Yet" : "No Open Ideas"}
        text="Type one below. Agents read them through MCP."
      />
    );
  }
  return (
    <EmptyState
      icon={<Inbox className="size-9" />}
      title="Inbox Zero"
      text="Type /project and an idea below, or just the idea to keep it here."
    />
  );
}

function Badge({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="flex shrink-0 items-center gap-1 rounded-full bg-tertiary-container px-2 py-0.5 text-xs font-medium text-on-tertiary-container">
      {icon}
      {children}
    </span>
  );
}
