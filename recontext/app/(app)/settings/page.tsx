import type { Metadata } from "next";
import { headers } from "next/headers";
import { RelativeTime } from "@/components/RelativeTime";
import { DeleteProjectButton, NewProjectForm, SignOutButton, SyncReposButton } from "@/components/SettingsControls";
import { TokenManager } from "@/components/TokenManager";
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

export default async function SettingsPage() {
  const user = await requireUser();
  const [projects, tokens, origin] = await Promise.all([getProjects(user.id), listTokens(user.id), publicOrigin()]);
  const repoCount = projects.filter((p) => p.githubRepoId !== null && !p.missing).length;
  const manual = projects.filter((p) => p.githubRepoId === null).sort((a, b) => a.slug.localeCompare(b.slug));

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 pt-16 sm:px-6 md:pt-6">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>

        <Section title="Account">
          <Row>
            <div className="min-w-0 flex-1">
              <div className="font-medium">{user.name}</div>
              <div className="text-sm text-muted">@{user.githubLogin}</div>
            </div>
            <SignOutButton />
          </Row>
        </Section>

        <Section title="GitHub Repos">
          <Row>
            <div className="min-w-0 flex-1 text-sm">
              <div>
                {repoCount} {repoCount === 1 ? "repo" : "repos"}
              </div>
              <div className="text-muted">
                {user.reposSyncedAt ? (
                  <>
                    Synced <RelativeTime iso={new Date(user.reposSyncedAt).toISOString()} />. Repeats every 6 hours.
                  </>
                ) : (
                  "Not synced yet."
                )}
              </div>
            </div>
            <SyncReposButton />
          </Row>
        </Section>

        <Section title="Other Projects" hint="For ideas that don't belong to a repo.">
          {manual.map((p) => (
            <Row key={p.id}>
              <div className="min-w-0 flex-1 truncate font-mono text-sm">/{p.slug}</div>
              <span className="text-xs text-muted">{p.ideaCount} ideas</span>
              <DeleteProjectButton id={p.id} slug={p.slug} ideaCount={p.ideaCount} />
            </Row>
          ))}
          <Row>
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
      </div>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="px-1 text-sm font-medium text-accent">{title}</h2>
      {hint && <p className="px-1 pb-1 text-sm text-muted">{hint}</p>}
      <div className="mt-2 divide-y divide-border overflow-hidden rounded-3xl border border-border bg-surface">{children}</div>
    </section>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-3 px-4 py-3">{children}</div>;
}
