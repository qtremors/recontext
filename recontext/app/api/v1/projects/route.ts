import { json, optionalString, readJson, withApiAuth } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { createProject, inboxOpenCount, listProjects } from "@/lib/services/projects";
import { projectJson } from "@/lib/serialize";

export const GET = withApiAuth(async (_request, userId) => {
  const [projects, inboxOpen] = await Promise.all([listProjects(userId), inboxOpenCount(userId)]);
  return json({ inbox: { openCount: inboxOpen }, projects: projects.map(projectJson) });
});

export const POST = withApiAuth(async (request, userId) => {
  const body = await readJson(request);
  const name = optionalString(body, "name");
  if (!name) throw new AppError("bad_request", "name is required.");
  const project = await createProject(userId, name, optionalString(body, "description"));
  return json({ project: projectJson({ ...project, openCount: 0, ideaCount: 0, lastIdeaAt: null }) }, 201);
});
