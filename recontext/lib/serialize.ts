import type { ProjectSummary } from "@/lib/services/projects";

/** Public shape of a project in the REST API and MCP tools. */
export function projectJson(project: ProjectSummary) {
  return {
    slug: project.slug,
    name: project.name,
    description: project.description,
    repo: project.githubFullName,
    url: project.htmlUrl,
    private: project.isPrivate,
    archived: project.archived,
    missing: project.missing,
    activeCount: project.activeCount,
    openCount: project.openCount,
    inProgressCount: project.inProgressCount,
    ideaCount: project.ideaCount,
    lastIdeaAt: project.lastIdeaAt?.toISOString() ?? null,
  };
}
