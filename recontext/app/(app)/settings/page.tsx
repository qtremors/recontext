import { FolderPlus, Keyboard, Smartphone } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Image from "next/image";
import { GithubIcon } from "@/components/icons";
import { RelativeTime } from "@/components/RelativeTime";
import { InstallRow, NewProjectForm, ProjectRow, SignOutButton, SyncReposButton } from "@/components/SettingsControls";
import { TokenManager } from "@/components/TokenManager";
import { TopBar } from "@/components/TopBar";
import { IconBadge } from "@/components/ui";
import { getProjects } from "@/lib/data";
import { listTokens } from "@/lib/services/tokens";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

async function publicOrigin(): Promise<string> {
  const configured = process.env.BETTER_AUTH_URL;
  if (configured) return configured.replace(/\/+$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
}

const SHORTCUTS: [string, string][] = [
  ["Ctrl K", "Jump to a project"],
  ["/", "Start an idea with a project"],
  ["Enter", "Save the idea"],
  ["Shift Enter", "New line"],
  ["Right-click", "Idea actions"],
];

export default async function SettingsPage() {
  const user = await requireUser();
  const [projects, tokens, origin] = await Promise.all([getProjects(user.id), listTokens(user.id), publicOrigin()]);
  const repoCount = projects.filter((p) => p.githubRepoId !== null && !p.missing).length;
  const privateCount = projects.filter((p) => p.githubRepoId !== null && !p.missing && p.isPrivate).length;
  const manual = projects.filter((p) => p.githubRepoId === null).sort((a, b) => a.slug.localeCompare(b.slug));

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <TopBar title="Settings" subtitle="Account, repos, projects and agent access" large />
      <div className="mx-auto w-full max-w-2xl space-y-7 px-4 pb-16 sm:px-6">
        <section className="flex items-center gap-4 rounded-[28px] bg-row p-5">
          {user.image ? (
            <Image src={user.image} alt="" width={64} height={64} className="rounded-full" unoptimized />
          ) : (
            <span className="size-16 rounded-full bg-raised-2" />
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-lg font-semibold">{user.name}</div>
            <div className="truncate text-sm text-faint">@{user.githubLogin}</div>
          </div>
          <SignOutButton />
        </section>

        <Section title="GitHub">
          <Row>
            <IconBadge tone={0}>
              <GithubIcon className="size-5" />
            </IconBadge>
            <div className="min-w-0 flex-1">
              <div className="font-medium">
                {repoCount} {repoCount === 1 ? "Repo" : "Repos"}
                {privateCount > 0 && <span className="font-normal text-faint"> · {privateCount} private</span>}
              </div>
              <div className="text-sm text-faint">
                {user.reposSyncedAt ? (
                  <>
                    Synced <RelativeTime iso={new Date(user.reposSyncedAt).toISOString()} />, then every 6 hours
                  </>
                ) : (
                  "Not synced yet"
                )}
              </div>
            </div>
            <SyncReposButton />
          </Row>
        </Section>

        <Section title="Other Projects" hint="For ideas that don't belong to a repo.">
          {manual.map((p) => (
            <ProjectRow key={p.id} id={p.id} slug={p.slug} ideaCount={p.ideaCount} />
          ))}
          <Row>
            <IconBadge tone={1}>
              <FolderPlus className="size-5" />
            </IconBadge>
            <NewProjectForm />
          </Row>
        </Section>

        <Section title="Agent Access" hint="Tokens for the MCP server and REST API. Each one acts as you.">
          <TokenManager
            origin={origin}
            tokens={tokens.map((t) => ({
              id: t.id,
              name: t.name,
              prefix: t.prefix,
              createdAt: t.createdAt.toISOString(),
              lastUsedAt: t.lastUsedAt?.toISOString() ?? null,
            }))}
          />
        </Section>

        <Section title="App">
          <InstallRow icon={<IconBadge tone={2}><Smartphone className="size-5" /></IconBadge>} />
          <div className="hidden px-5 py-4 md:block">
            <div className="mb-3 flex items-center gap-4">
              <IconBadge tone={0}>
                <Keyboard className="size-5" />
              </IconBadge>
              <span className="font-medium">Keyboard Shortcuts</span>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 pl-14 text-sm">
              {SHORTCUTS.map(([keys, action]) => (
                <div key={keys} className="contents">
                  <dt>
                    <kbd className="rounded-md bg-raised-2 px-2 py-0.5 font-sans text-xs text-muted">{keys}</kbd>
                  </dt>
                  <dd className="text-muted">{action}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="px-4 text-sm font-medium text-primary">{title}</h2>
      {hint && <p className="px-4 pt-0.5 text-sm text-faint">{hint}</p>}
      <div className="group-connected mt-3">{children}</div>
    </section>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-[72px] items-center gap-4 px-5 py-3">{children}</div>;
}
