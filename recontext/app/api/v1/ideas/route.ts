import { json, optionalString, readJson, withApiAuth } from "@/lib/api";
import { INBOX_SLUG } from "@/lib/capture";
import { AppError } from "@/lib/errors";
import { addIdea, captureIdea, listIdeas, parseStatusFilter } from "@/lib/services/ideas";
import { resolveProjectId } from "@/lib/services/projects";

/**
 * GET /api/v1/ideas?project=slug|inbox&status=active|open|in_progress|done|dropped|all&q=text&limit=100&before=ISO
 * Status defaults to active (open plus in progress).
 * Without `project`, ideas from every project and the Inbox are returned.
 */
export const GET = withApiAuth(async (request, userId) => {
  const params = new URL(request.url).searchParams;
  const project = params.get("project");
  const before = params.get("before");
  const beforeDate = before ? new Date(before) : undefined;
  if (beforeDate && Number.isNaN(beforeDate.getTime())) throw new AppError("bad_request", "before must be an ISO date.");

  const ideas = await listIdeas(userId, {
    projectId: project ? await resolveProjectId(userId, project) : "any",
    status: parseStatusFilter(params.get("status")),
    query: params.get("q") ?? undefined,
    limit: Number(params.get("limit")) || undefined,
    before: beforeDate,
  });
  return json({ ideas });
});

/**
 * POST /api/v1/ideas
 * `{ "text": "/slug idea" }` parses a leading slug like the composer does, or
 * `{ "project": "slug", "body": "idea" }` sets the project explicitly.
 */
export const POST = withApiAuth(async (request, userId) => {
  const body = await readJson(request);
  const text = optionalString(body, "text");
  const project = optionalString(body, "project");
  const ideaBody = optionalString(body, "body");

  const idea =
    text !== undefined
      ? await captureIdea(userId, { text, defaultProjectSlug: null, source: "api" })
      : await addIdea(userId, project ?? INBOX_SLUG, ideaBody ?? "", "api");
  return json({ idea }, 201);
});
