import { json, optionalString, readJson, withApiAuth } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { STATUS_ERROR } from "@/lib/status";
import { deleteIdea, getIdea, isStatus, updateIdea } from "@/lib/services/ideas";

type Context = { params: Promise<{ id: string }> };

export const GET = withApiAuth<Context>(async (_request, userId, { params }) => {
  const { id } = await params;
  return json({ idea: await getIdea(userId, id) });
});

/** PATCH `{ "status"?: "open"|"in_progress"|"done"|"dropped", "project"?: "slug"|"inbox", "body"?: "text" }` */
export const PATCH = withApiAuth<Context>(async (request, userId, { params }) => {
  const { id } = await params;
  const body = await readJson(request);
  const status = optionalString(body, "status");
  if (status !== undefined && !isStatus(status)) throw new AppError("bad_request", STATUS_ERROR);

  const idea = await updateIdea(userId, id, {
    status,
    projectSlug: optionalString(body, "project"),
    body: optionalString(body, "body"),
  });
  return json({ idea });
});

export const DELETE = withApiAuth<Context>(async (_request, userId, { params }) => {
  const { id } = await params;
  await deleteIdea(userId, id);
  return new Response(null, { status: 204 });
});
