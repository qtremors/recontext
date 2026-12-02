import { cache } from "react";
import { inboxActiveCount, listProjects } from "@/lib/services/projects";

/** Per-request cached reads shared by the app layout and pages. */
export const getProjects = cache((userId: string) => listProjects(userId));
export const getInboxActiveCount = cache((userId: string) => inboxActiveCount(userId));

export type ProjectOption = { slug: string; name: string };

/** Projects as the navigation shows them. Archived or missing repos without ideas are hidden. */
export async function getNavProjects(userId: string) {
  const projects = await getProjects(userId);
  return projects.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description || (p.githubFullName ?? null),
    activeCount: p.activeCount,
    hidden: (p.archived || p.missing) && p.ideaCount === 0,
    hasIdeas: p.ideaCount > 0,
  }));
}

/** Projects offered in `/` completion and Move menus: hidden repos are left out unless they hold ideas. */
export async function getProjectOptions(userId: string): Promise<ProjectOption[]> {
  const projects = await getProjects(userId);
  return projects
    .filter((p) => (!p.archived && !p.missing) || p.ideaCount > 0)
    .map((p) => ({ slug: p.slug, name: p.name }));
}
