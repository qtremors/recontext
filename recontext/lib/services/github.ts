import { and, eq, isNotNull, notInArray, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { uniqueSlug } from "@/lib/capture";
import { db } from "@/lib/db";
import { account, projects, user } from "@/lib/db/schema";
import { AppError } from "@/lib/errors";

/** Repos are re-synced in the background when the last sync is older than this. */
export const REPO_SYNC_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const MAX_PAGES = 20;

type GithubRepo = {
  id: number;
  name: string;
  full_name: string;
  owner: { login: string };
  description: string | null;
  html_url: string;
  private: boolean;
  archived: boolean;
  pushed_at: string | null;
};

export type SyncResult = { total: number; added: number; missing: number };

async function githubToken(userId: string): Promise<string> {
  const [row] = await db()
    .select({ id: account.id })
    .from(account)
    .where(and(eq(account.userId, userId), eq(account.providerId, "github")))
    .limit(1);
  if (!row) throw new AppError("unauthorized", "No GitHub account linked. Sign in again.");

  try {
    const tokens = await auth().api.getAccessToken({ body: { accountId: row.id, userId } });
    if (!tokens.accessToken) throw new Error("empty token");
    return tokens.accessToken;
  } catch {
    throw new AppError("unauthorized", "GitHub access expired. Sign out and sign in again.");
  }
}

async function fetchRepos(token: string): Promise<GithubRepo[]> {
  const repos: GithubRepo[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const response = await fetch(`https://api.github.com/user/repos?per_page=100&page=${page}&sort=pushed`, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "User-Agent": "ReConText",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
    });
    if (response.status === 401) throw new AppError("unauthorized", "GitHub rejected the token. Sign in again.");
    if (!response.ok) throw new AppError("upstream", `GitHub returned ${response.status} while listing repos.`);
    const batch = (await response.json()) as GithubRepo[];
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  return repos;
}

/**
 * Mirrors the user's GitHub repos into projects. Existing projects keep their slug
 * (so `/slug` habits survive a rename); new repos get a free slug. Repos that
 * disappear are flagged `missing` rather than deleted, so their ideas stay put.
 */
export async function syncRepos(userId: string): Promise<SyncResult> {
  const repos = await fetchRepos(await githubToken(userId));

  const existing = await db()
    .select({ slug: projects.slug, githubRepoId: projects.githubRepoId })
    .from(projects)
    .where(eq(projects.userId, userId));
  const known = new Set(existing.map((row) => row.githubRepoId).filter((id): id is number => id !== null));
  const taken = new Set(existing.map((row) => row.slug));

  let added = 0;
  const now = new Date();
  const values = repos.map((repo) => {
    let slug = "";
    if (!known.has(repo.id)) {
      slug = uniqueSlug(repo.name, repo.owner.login, taken);
      taken.add(slug);
      added++;
    }
    return {
      id: crypto.randomUUID(),
      userId,
      // Ignored on conflict: existing rows keep their slug.
      slug,
      name: repo.name,
      description: repo.description,
      githubRepoId: repo.id,
      githubFullName: repo.full_name,
      htmlUrl: repo.html_url,
      isPrivate: repo.private,
      archived: repo.archived,
      missing: false,
      pushedAt: repo.pushed_at ? new Date(repo.pushed_at) : null,
      updatedAt: now,
    };
  });

  const statements = [];
  if (values.length > 0) {
    statements.push(
      db()
        .insert(projects)
        .values(values)
        .onConflictDoUpdate({
          target: [projects.userId, projects.githubRepoId],
          set: {
            name: sql`excluded.name`,
            description: sql`excluded.description`,
            githubFullName: sql`excluded.github_full_name`,
            htmlUrl: sql`excluded.html_url`,
            isPrivate: sql`excluded.is_private`,
            archived: sql`excluded.archived`,
            missing: sql`false`,
            pushedAt: sql`excluded.pushed_at`,
            updatedAt: now,
          },
        }),
    );
  }

  const seen = repos.map((repo) => repo.id);
  const missingWhere = and(
    eq(projects.userId, userId),
    isNotNull(projects.githubRepoId),
    eq(projects.missing, false),
    seen.length > 0 ? notInArray(projects.githubRepoId, seen) : undefined,
  );
  const missingUpdate = db()
    .update(projects)
    .set({ missing: true, updatedAt: now })
    .where(missingWhere)
    .returning({ id: projects.id });
  const userUpdate = db().update(user).set({ reposSyncedAt: now }).where(eq(user.id, userId));

  const results = await db().batch([missingUpdate, userUpdate, ...statements]);
  return { total: repos.length, added, missing: results[0].length };
}

export function needsRepoSync(reposSyncedAt: Date | null | undefined): boolean {
  if (!reposSyncedAt) return true;
  return Date.now() - new Date(reposSyncedAt).getTime() > REPO_SYNC_MAX_AGE_MS;
}

/**
 * Syncs only when the stored sync time is stale. The browser calls this after the
 * page shows, so a slow GitHub round trip never blocks rendering.
 */
export async function syncReposIfStale(userId: string): Promise<SyncResult | null> {
  const [row] = await db().select({ syncedAt: user.reposSyncedAt }).from(user).where(eq(user.id, userId)).limit(1);
  if (!needsRepoSync(row?.syncedAt)) return null;
  return syncRepos(userId);
}
