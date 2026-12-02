import { after } from "next/server";
import { Shell } from "@/components/Shell";
import { getInboxOpenCount, getProjects } from "@/lib/data";
import { needsRepoSync, syncRepos } from "@/lib/services/github";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [projects, inboxOpen] = await Promise.all([getProjects(user.id), getInboxOpenCount(user.id)]);

  // Keep repos fresh without slowing the page: sync after the response is sent.
  if (needsRepoSync(user.reposSyncedAt)) {
    after(async () => {
      try {
        await syncRepos(user.id);
      } catch (error) {
        console.error("Background repo sync failed", error);
      }
    });
  }

  const navProjects = projects.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    openCount: p.openCount,
    hidden: (p.archived || p.missing) && p.ideaCount === 0,
    hasIdeas: p.ideaCount > 0,
  }));

  return (
    <Shell
      user={{ name: user.name, login: user.githubLogin ?? null, image: user.image ?? null }}
      inboxOpen={inboxOpen}
      projects={navProjects}
      firstSync={!user.reposSyncedAt}
    >
      {children}
    </Shell>
  );
}
