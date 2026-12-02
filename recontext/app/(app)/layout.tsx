import { Shell } from "@/components/Shell";
import { getInboxOpenCount, getProjects } from "@/lib/data";
import { needsRepoSync } from "@/lib/services/github";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [projects, inboxOpen] = await Promise.all([getProjects(user.id), getInboxOpenCount(user.id)]);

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
      // Repo sync runs from the browser after the page shows, then refreshes the sidebar itself.
      syncStale={needsRepoSync(user.reposSyncedAt)}
    >
      {children}
    </Shell>
  );
}
