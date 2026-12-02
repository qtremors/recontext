import { and, desc, eq, ilike, isNull, lt, or, sql, type SQL } from "drizzle-orm";
import { MAX_IDEA_LENGTH, parseCapture } from "@/lib/capture";
import { db } from "@/lib/db";
import { ideas, IDEA_STATUSES, projects, type IdeaSource, type IdeaStatus } from "@/lib/db/schema";
import { AppError } from "@/lib/errors";
import { resolveProject, resolveProjectId } from "@/lib/services/projects";
import type { Project } from "@/lib/db/schema";

export type IdeaView = {
  id: string;
  body: string;
  status: IdeaStatus;
  source: IdeaSource;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
  project: { slug: string; name: string } | null;
};

export type StatusFilter = IdeaStatus | "all";

export type IdeaQuery = {
  /** A project id, null for the Inbox, or "any" for every project. */
  projectId: string | null | "any";
  status?: StatusFilter;
  /** Free text: full-text match or substring. */
  query?: string;
  limit?: number;
  /** Only ideas created before this time (for paging back). */
  before?: Date;
};

const DEFAULT_LIMIT = 200;
const MAX_QUERY_LENGTH = 200;
const MAX_LIMIT = 500;

export function isStatus(value: unknown): value is IdeaStatus {
  return typeof value === "string" && (IDEA_STATUSES as readonly string[]).includes(value);
}

export function parseStatusFilter(value: unknown, fallback: StatusFilter = "open"): StatusFilter {
  if (value === "all") return "all";
  return isStatus(value) ? value : fallback;
}

function toView(row: {
  id: string;
  body: string;
  status: IdeaStatus;
  source: IdeaSource;
  createdAt: Date;
  updatedAt: Date;
  closedAt: Date | null;
  projectSlug: string | null;
  projectName: string | null;
}): IdeaView {
  return {
    id: row.id,
    body: row.body,
    status: row.status,
    source: row.source,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    closedAt: row.closedAt?.toISOString() ?? null,
    project: row.projectSlug && row.projectName ? { slug: row.projectSlug, name: row.projectName } : null,
  };
}

const viewColumns = {
  id: ideas.id,
  body: ideas.body,
  status: ideas.status,
  source: ideas.source,
  createdAt: ideas.createdAt,
  updatedAt: ideas.updatedAt,
  closedAt: ideas.closedAt,
  projectSlug: projects.slug,
  projectName: projects.name,
};

/** Ideas newest first. Callers that render a chat reverse the page. */
export async function listIdeas(userId: string, options: IdeaQuery): Promise<IdeaView[]> {
  const limit = Math.min(Math.max(options.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
  const filters: (SQL | undefined)[] = [eq(ideas.userId, userId)];

  if (options.projectId === null) filters.push(isNull(ideas.projectId));
  else if (options.projectId !== "any") filters.push(eq(ideas.projectId, options.projectId));

  const status = options.status ?? "open";
  if (status !== "all") filters.push(eq(ideas.status, status));
  if (options.before) filters.push(lt(ideas.createdAt, options.before));

  const query = options.query?.trim().slice(0, MAX_QUERY_LENGTH);
  let order: SQL[] = [desc(ideas.createdAt)];
  if (query) {
    const tsQuery = sql`websearch_to_tsquery('simple', ${query})`;
    const escaped = query.replace(/[\\%_]/g, (ch) => `\\${ch}`);
    filters.push(or(sql`${ideas.search} @@ ${tsQuery}`, ilike(ideas.body, `%${escaped}%`)));
    order = [desc(sql`ts_rank(${ideas.search}, ${tsQuery})`), desc(ideas.createdAt)];
  }

  const rows = await db()
    .select(viewColumns)
    .from(ideas)
    .leftJoin(projects, eq(projects.id, ideas.projectId))
    .where(and(...filters))
    .orderBy(...order)
    .limit(limit);
  return rows.map(toView);
}

export async function getIdea(userId: string, id: string): Promise<IdeaView> {
  const [row] = await db()
    .select(viewColumns)
    .from(ideas)
    .leftJoin(projects, eq(projects.id, ideas.projectId))
    .where(and(eq(ideas.userId, userId), eq(ideas.id, id)))
    .limit(1);
  if (!row) throw new AppError("not_found", "Idea not found.");
  return toView(row);
}

function cleanBody(body: string): string {
  const text = body.replace(/\r\n?/g, "\n").trim();
  if (!text) throw new AppError("bad_request", "The idea is empty.");
  if (text.length > MAX_IDEA_LENGTH) {
    throw new AppError("bad_request", `Ideas are limited to ${MAX_IDEA_LENGTH.toLocaleString("en")} characters.`);
  }
  return text;
}

export type CaptureInput = {
  /** Raw composer text. A leading `/slug` picks the project. */
  text: string;
  /** Slug of the thread the text was typed in, used when it has no `/slug`. Null or `inbox` is the Inbox. */
  defaultProjectSlug?: string | null;
  source: IdeaSource;
  /** Optional id chosen by the client, so an optimistic copy and the saved idea share a key. */
  id?: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Saves one idea from composer-style text and returns it. */
export async function captureIdea(userId: string, input: CaptureInput): Promise<IdeaView> {
  const parsed = parseCapture(input.text);
  // Both paths resolve through the user's own projects, so a client can never file into someone else's.
  const project = await resolveProject(userId, parsed.slug ?? input.defaultProjectSlug);
  if (input.id !== undefined && !UUID.test(input.id)) throw new AppError("bad_request", "Invalid idea id.");
  return insertIdea(userId, project, cleanBody(parsed.body), input.source, input.id);
}

/** Saves one idea with an explicit project slug (`inbox` or empty for the Inbox). */
export async function addIdea(userId: string, projectSlug: string | null | undefined, body: string, source: IdeaSource): Promise<IdeaView> {
  const project = await resolveProject(userId, projectSlug);
  return insertIdea(userId, project, cleanBody(body), source);
}

async function insertIdea(
  userId: string,
  project: Project | null,
  body: string,
  source: IdeaSource,
  id: string = crypto.randomUUID(),
): Promise<IdeaView> {
  const [row] = await db()
    .insert(ideas)
    .values({ id: id.toLowerCase(), userId, projectId: project?.id ?? null, body, source })
    .onConflictDoNothing({ target: ideas.id })
    .returning();
  // Nothing inserted means this id was saved already (a retried send): return that idea.
  if (!row) return getIdea(userId, id.toLowerCase());
  return toView({ ...row, projectSlug: project?.slug ?? null, projectName: project?.name ?? null });
}

export type IdeaPatch = {
  status?: IdeaStatus;
  /** A project slug, or `inbox` to move the idea out of its project. */
  projectSlug?: string;
  body?: string;
};

export async function updateIdea(userId: string, id: string, patch: IdeaPatch): Promise<IdeaView> {
  const now = new Date();
  const set: Partial<typeof ideas.$inferInsert> = { updatedAt: now };

  if (patch.status !== undefined) {
    if (!isStatus(patch.status)) throw new AppError("bad_request", "Status must be open, done or dropped.");
    set.status = patch.status;
    set.closedAt = patch.status === "open" ? null : now;
  }
  if (patch.projectSlug !== undefined) set.projectId = await resolveProjectId(userId, patch.projectSlug);
  if (patch.body !== undefined) set.body = cleanBody(patch.body);

  const updated = await db()
    .update(ideas)
    .set(set)
    .where(and(eq(ideas.userId, userId), eq(ideas.id, id)))
    .returning({ id: ideas.id });
  if (updated.length === 0) throw new AppError("not_found", "Idea not found.");
  return getIdea(userId, id);
}

export async function deleteIdea(userId: string, id: string): Promise<void> {
  const deleted = await db()
    .delete(ideas)
    .where(and(eq(ideas.userId, userId), eq(ideas.id, id)))
    .returning({ id: ideas.id });
  if (deleted.length === 0) throw new AppError("not_found", "Idea not found.");
}

export type StatusCounts = Record<IdeaStatus, number>;

/** Idea counts per status for one project, or the Inbox when projectId is null. */
export async function statusCounts(userId: string, projectId: string | null): Promise<StatusCounts> {
  const rows = await db()
    .select({ status: ideas.status, value: sql<number>`count(*)`.mapWith(Number) })
    .from(ideas)
    .where(and(eq(ideas.userId, userId), projectId === null ? isNull(ideas.projectId) : eq(ideas.projectId, projectId)))
    .groupBy(ideas.status);
  const counts: StatusCounts = { open: 0, done: 0, dropped: 0 };
  for (const row of rows) counts[row.status] = row.value;
  return counts;
}
