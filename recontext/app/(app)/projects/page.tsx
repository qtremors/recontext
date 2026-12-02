import type { Metadata } from "next";
import { ProjectList } from "@/components/ProjectList";
import { TopBar } from "@/components/TopBar";
import { getNavProjects } from "@/lib/data";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Projects" };

/** Projects screen for phones and tablets; large screens also keep the list in a side pane. */
export default async function ProjectsPage() {
  const user = await requireUser();
  const projects = await getNavProjects(user.id);
  const withIdeas = projects.filter((p) => p.activeCount > 0).length;

  return (
    <>
      <TopBar
        title="Projects"
        subtitle={`${projects.length} ${projects.length === 1 ? "project" : "projects"} · ${withIdeas} with active ideas`}
      />
      <ProjectList projects={projects} variant="page" />
    </>
  );
}
