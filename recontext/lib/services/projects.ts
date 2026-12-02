import { and, asc, count, eq, getTableColumns, inArray, isNull, sql } from "drizzle-orm";
import { INBOX_SLUG, RESERVED_SLUGS, slugify } from "@/lib/capture";
import { db } from "@/lib/db";
import { ideas, projects, type Project } from "@/lib/db/schema";
import { AppError } from "@/lib/errors";

export type ProjectSummary = Project & {
  /** Open plus in progress. */
  activeCount: number;
  openCount: number;
  inProgressCount: number;
  ideaCount: number;
  lastIdeaAt: Date | null;
};

/** All of a user's projects with idea counts, most recently active first, then by name. */
export async function listProjects(userId: string): Promise<ProjectSummary[]> {
  const rows = await db()
    .select({
      ...getTableColumns(projects),
      activeCount: sql<number>`count(${ideas.id}) filter (where ${ideas.status} in ('open', 'in_progress'))`.mapWith(Number),
      openCount: sql<number>`count(${ideas.id}) filter (where ${ideas.status} = 'open')`.mapWith(Number),
      inProgressCount: sql<number>`count(${ideas.id}) filter (where ${ideas.status} = 'in_progress')`.mapWith(Number),
      ideaCount: sql<number>`count(${ideas.id})`.mapWith(Number),
      lastIdeaAt: sql<string | null>`max(${ideas.createdAt})`,
    })
    .from(projects)
    .leftJoin(ideas, eq(ideas.projectId, projects.id))
    .where(eq(projects.userId, userId))
    .groupBy(projects.id)
    .orderBy(asc(projects.slug));

  return rows
    .map((row) => ({ ...row, lastIdeaAt: row.lastIdeaAt ? new Date(row.lastIdeaAt) : null }))
    .sort((a, b) => (b.lastIdeaAt?.getTime() ?? 0) - (a.lastIdeaAt?.getTime() ?? 0));
}

/** Open plus in-progress ideas in the Inbox. */
export async function inboxActiveCount(userId: string): Promise<number> {
  const [row] = await db()
    .select({ value: count() })
    .from(ideas)
    .where(and(eq(ideas.userId, userId), isNull(ideas.projectId), inArray(ideas.status, ["open", "in_progress"])));
  return row?.value ?? 0;
}

export async function findProjectBySlug(userId: string, slug: string): Promise<Project | null> {
  const [row] = await db()
    .select()
    .from(projects)
    .where(and(eq(projects.userId, userId), eq(projects.slug, slug.toLowerCase())))
    .limit(1);
  return row ?? null;
}

/**
 * Resolves a slug to a project id. `inbox` (or an empty value) means no project.
 * Throws a readable error for unknown slugs so a typo never lands in the wrong place.
 */
export async function resolveProjectId(userId: string, slug: string | null | undefined): Promise<string | null> {
  return (await resolveProject(userId, slug))?.id ?? null;
}

/** Like resolveProjectId, but returns the project so callers can skip a second lookup. */
export async function resolveProject(userId: string, slug: string | null | undefined): Promise<Project | null> {
  if (!slug || slug.toLowerCase() === INBOX_SLUG) return null;
  const project = await findProjectBySlug(userId, slug);
  if (!project) throw new AppError("not_found", `No project called /${slug.toLowerCase()}.`);
  return project;
}

/** Creates a project that is not tied to a GitHub repo. */
export async function createProject(userId: string, name: string, description?: string): Promise<Project> {
  const cleanName = name.trim().slice(0, 100);
  const slug = slugify(cleanName);
  if (!slug) throw new AppError("bad_request", "Use letters or numbers in the project name.");
  if (RESERVED_SLUGS.has(slug)) throw new AppError("conflict", `/${slug} is reserved. Pick another name.`);
  if (await findProjectBySlug(userId, slug)) throw new AppError("conflict", `/${slug} already exists.`);

  const [row] = await db()
    .insert(projects)
    .values({
      id: crypto.randomUUID(),
      userId,
      slug,
      name: cleanName,
      description: description?.trim() || null,
    })
    .returning();
  return row;
}

/** Deletes a project that is not tied to a GitHub repo. Its ideas move to the Inbox. */
export async function deleteManualProject(userId: string, projectId: string): Promise<void> {
  const [row] = await db()
    .select({ githubRepoId: projects.githubRepoId })
    .from(projects)
    .where(and(eq(projects.userId, userId), eq(projects.id, projectId)))
    .limit(1);
  if (!row) throw new AppError("not_found", "Project not found.");
  if (row.githubRepoId !== null) {
    throw new AppError("bad_request", "Repo projects follow GitHub. Delete or archive the repo there instead.");
  }
  await db().delete(projects).where(and(eq(projects.userId, userId), eq(projects.id, projectId)));
}
