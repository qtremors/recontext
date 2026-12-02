import { json, optionalString, readJson, withApiAuth } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { createProject, inboxActiveCount, listProjects } from "@/lib/services/projects";
import { projectJson } from "@/lib/serialize";

export const GET = withApiAuth(async (_request, userId) => {
  const [projects, inboxActive] = await Promise.all([listProjects(userId), inboxActiveCount(userId)]);
  return json({ inbox: { activeCount: inboxActive }, projects: projects.map(projectJson) });
});

export const POST = withApiAuth(async (request, userId) => {
  const body = await readJson(request);
  const name = optionalString(body, "name");
  if (!name) throw new AppError("bad_request", "name is required.");
  const project = await createProject(userId, name, optionalString(body, "description"));
  return json({ project: projectJson({ ...project, activeCount: 0, openCount: 0, inProgressCount: 0, ideaCount: 0, lastIdeaAt: null }) }, 201);
});
