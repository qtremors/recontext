import { cache } from "react";
import { inboxOpenCount, listProjects } from "@/lib/services/projects";

/** Per-request cached reads shared by the app layout and pages. */
export const getProjects = cache((userId: string) => listProjects(userId));
export const getInboxOpenCount = cache((userId: string) => inboxOpenCount(userId));

export type ProjectOption = { slug: string; name: string };

/** Projects offered in `/` completion and Move menus: hidden repos are left out unless they hold ideas. */
export async function getProjectOptions(userId: string): Promise<ProjectOption[]> {
  const projects = await getProjects(userId);
  return projects
    .filter((p) => (!p.archived && !p.missing) || p.ideaCount > 0)
    .map((p) => ({ slug: p.slug, name: p.name }));
}
