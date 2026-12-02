import { Shell } from "@/components/Shell";
import { getInboxActiveCount, getNavProjects } from "@/lib/data";
import { needsRepoSync } from "@/lib/services/github";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [navProjects, inboxActive] = await Promise.all([getNavProjects(user.id), getInboxActiveCount(user.id)]);

  return (
    <Shell
      user={{ name: user.name, login: user.githubLogin ?? null, image: user.image ?? null }}
      inboxActive={inboxActive}
      projects={navProjects}
      // Repo sync runs from the browser after the page shows, then refreshes the sidebar itself.
      syncStale={needsRepoSync(user.reposSyncedAt)}
    >
      {children}
    </Shell>
  );
}
