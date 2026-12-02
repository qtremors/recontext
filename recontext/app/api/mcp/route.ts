import type { AuthInfo, McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { bearerToken } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { addIdea, deleteIdea, getIdea, listIdeas, parseStatusFilter, updateIdea, type IdeaView } from "@/lib/services/ideas";
import { inboxActiveCount, listProjects, resolveProjectId } from "@/lib/services/projects";
import { IDEA_STATUSES, STATUS_FILTERS } from "@/lib/status";
import { projectJson } from "@/lib/serialize";
import { verifyToken } from "@/lib/services/tokens";
import { version } from "@/package.json";

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };

function userIdFrom(authInfo: AuthInfo | undefined): string {
  const userId = authInfo?.extra?.userId;
  if (typeof userId !== "string") throw new AppError("unauthorized", "Missing API token.");
  return userId;
}

/** Runs a tool body and turns readable errors into tool errors instead of protocol failures. */
async function run(authInfo: AuthInfo | undefined, body: (userId: string) => Promise<unknown>): Promise<ToolResult> {
  try {
    const result = await body(userIdFrom(authInfo));
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  } catch (error) {
    const message = error instanceof AppError ? error.message : "Internal error.";
    if (!(error instanceof AppError)) console.error(error);
    return { content: [{ type: "text", text: message }], isError: true };
  }
}

function compactIdea(idea: IdeaView) {
  return {
    id: idea.id,
    project: idea.project?.slug ?? "inbox",
    status: idea.status,
    body: idea.body,
    createdAt: idea.createdAt,
    updatedAt: idea.updatedAt,
  };
}

const statusSchema = z
  .enum(IDEA_STATUSES)
  .describe("open (to do), in_progress (being worked on), done, or dropped (no longer applies).");
const filterSchema = z.enum(STATUS_FILTERS);

function registerTools(server: McpServer) {
  server.registerTool(
    "list_projects",
    {
      title: "List Projects",
      description:
        "List the user's projects (mostly GitHub repos) with idea counts: activeCount is open plus in_progress. Use the slug with the other tools. 'inbox' holds ideas with no project.",
      inputSchema: z.object({
        only_with_ideas: z.boolean().optional().describe("Only projects with at least one open or in-progress idea."),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ only_with_ideas }, ctx) =>
      run(ctx.http?.authInfo, async (userId) => {
        const [projects, inboxActive] = await Promise.all([listProjects(userId), inboxActiveCount(userId)]);
        const visible = only_with_ideas ? projects.filter((p) => p.activeCount > 0) : projects;
        return { inbox: { activeCount: inboxActive }, projects: visible.map(projectJson) };
      }),
  );

  server.registerTool(
    "get_ideas",
    {
      title: "Get Ideas",
      description:
        "Get captured ideas for a project, newest first. Defaults to active ideas (open and in_progress). Pass project 'inbox' for unfiled ideas; omit it for every project.",
      inputSchema: z.object({
        project: z.string().optional().describe("Project slug, or 'inbox'."),
        status: filterSchema.optional().describe("active (default) is open plus in_progress; or one status, or all."),
        limit: z.number().int().min(1).max(500).optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ project, status, limit }, ctx) =>
      run(ctx.http?.authInfo, async (userId) => {
        const projectId = project ? await resolveProjectId(userId, project) : "any";
        const ideas = await listIdeas(userId, { projectId, status: parseStatusFilter(status), limit: limit ?? 100 });
        return { count: ideas.length, ideas: ideas.map(compactIdea) };
      }),
  );

  server.registerTool(
    "search_ideas",
    {
      title: "Search Ideas",
      description: "Search idea text across projects. Matches words and substrings.",
      inputSchema: z.object({
        query: z.string().min(1),
        project: z.string().optional().describe("Limit to one project slug, or 'inbox'."),
        status: filterSchema.optional().describe("Defaults to 'all'."),
        limit: z.number().int().min(1).max(200).optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ query, project, status, limit }, ctx) =>
      run(ctx.http?.authInfo, async (userId) => {
        const projectId = project ? await resolveProjectId(userId, project) : "any";
        const ideas = await listIdeas(userId, {
          projectId,
          status: parseStatusFilter(status, "all"),
          query,
          limit: limit ?? 50,
        });
        return { count: ideas.length, ideas: ideas.map(compactIdea) };
      }),
  );

  server.registerTool(
    "add_idea",
    {
      title: "Add Idea",
      description: "Save a new idea under a project slug, or in the inbox when no project is given.",
      inputSchema: z.object({
        body: z.string().min(1),
        project: z.string().optional().describe("Project slug. Omit for the inbox."),
      }),
    },
    async ({ body, project }, ctx) =>
      run(ctx.http?.authInfo, async (userId) => ({ idea: compactIdea(await addIdea(userId, project, body, "mcp")) })),
  );

  server.registerTool(
    "update_idea",
    {
      title: "Update Idea",
      description:
        "Change an idea's status, project or text. Set 'in_progress' when you start on an idea, 'done' once you have acted on it, 'dropped' when it no longer applies, or 'open' to put it back.",
      inputSchema: z.object({
        id: z.string().min(1),
        status: statusSchema.optional(),
        project: z.string().optional().describe("Move to this project slug, or 'inbox'."),
        body: z.string().min(1).optional().describe("Replace the idea text."),
      }),
      annotations: { idempotentHint: true },
    },
    async ({ id, status, project, body }, ctx) =>
      run(ctx.http?.authInfo, async (userId) => ({
        idea: compactIdea(await updateIdea(userId, id, { status, projectSlug: project, body })),
      })),
  );

  server.registerTool(
    "delete_idea",
    {
      title: "Delete Idea",
      description:
        "Permanently delete an idea. Only when the user asks for deletion; to close an idea, use update_idea with status 'done' or 'dropped' instead.",
      inputSchema: z.object({ id: z.string().min(1) }),
      annotations: { destructiveHint: true, idempotentHint: false },
    },
    async ({ id }, ctx) =>
      run(ctx.http?.authInfo, async (userId) => {
        // Read first so the reply says what was deleted.
        const idea = await getIdea(userId, id);
        await deleteIdea(userId, id);
        return { deleted: compactIdea(idea) };
      }),
  );
}

const mcp = createMcpHandler(registerTools, {
  serverInfo: { name: "recontext", version },
});

const handler = withMcpAuth(
  mcp,
  async (request, token) => {
    const owner = await verifyToken(token ?? bearerToken(request));
    if (!owner) return undefined;
    return { token: owner.tokenId, clientId: owner.tokenId, scopes: [], extra: { userId: owner.userId } };
  },
  { required: true },
);

export { handler as DELETE, handler as GET, handler as POST };
