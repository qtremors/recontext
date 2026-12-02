"use server";

import { revalidatePath } from "next/cache";
import { OLDER_PAGE_SIZE } from "@/lib/capture";
import { STATUS_ERROR } from "@/lib/status";
import { AppError, errorMessage } from "@/lib/errors";
import { requireUser } from "@/lib/session";
import { syncRepos, syncReposIfStale, type SyncResult } from "@/lib/services/github";
import {
  captureIdea,
  deleteIdea,
  isStatus,
  listIdeas,
  parseStatusFilter,
  updateIdea,
  type IdeaView,
} from "@/lib/services/ideas";
import { createProject, deleteManualProject, resolveProjectId } from "@/lib/services/projects";
import { createToken, revokeToken, type TokenView } from "@/lib/services/tokens";

// Server actions are public HTTP endpoints: every one starts with requireUser()
// and passes the session user's id down, never an id from the client.

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

async function attempt<T>(body: (userId: string) => Promise<T>): Promise<ActionResult<T>> {
  const user = await requireUser();
  try {
    const data = await body(user.id);
    revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function captureAction(text: string, threadSlug: string | null, clientId?: string): Promise<ActionResult<IdeaView>> {
  return attempt((userId) =>
    captureIdea(userId, { text: String(text), defaultProjectSlug: threadSlug, source: "web", id: clientId }),
  );
}

/** A page of ideas created before `before`, oldest first. Read-only, so nothing is revalidated. */
export async function olderIdeasAction(threadSlug: string | null, status: string, before: string): Promise<ActionResult<IdeaView[]>> {
  const user = await requireUser();
  try {
    const cursor = new Date(before);
    if (Number.isNaN(cursor.getTime())) throw new AppError("bad_request", "Invalid cursor.");
    const projectId = await resolveProjectId(user.id, threadSlug);
    const page = await listIdeas(user.id, { projectId, status: parseStatusFilter(status), before: cursor, limit: OLDER_PAGE_SIZE });
    return { ok: true, data: page.toReversed() };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function setStatusAction(id: string, status: string): Promise<ActionResult<IdeaView>> {
  return attempt((userId) => {
    if (!isStatus(status)) throw new AppError("bad_request", STATUS_ERROR);
    return updateIdea(userId, id, { status });
  });
}

export async function moveIdeaAction(id: string, projectSlug: string): Promise<ActionResult<IdeaView>> {
  return attempt((userId) => updateIdea(userId, id, { projectSlug }));
}

export async function editIdeaAction(id: string, body: string): Promise<ActionResult<IdeaView>> {
  return attempt((userId) => updateIdea(userId, id, { body: String(body) }));
}

export async function deleteIdeaAction(id: string): Promise<ActionResult> {
  return attempt(async (userId) => {
    await deleteIdea(userId, id);
    return null;
  });
}

export async function syncReposAction(): Promise<ActionResult<SyncResult>> {
  return attempt((userId) => syncRepos(userId));
}

/** Background sync the shell starts after render. Null when nothing was stale. */
export async function autoSyncAction(): Promise<ActionResult<SyncResult | null>> {
  const user = await requireUser();
  try {
    const result = await syncReposIfStale(user.id);
    if (result) revalidatePath("/", "layout");
    return { ok: true, data: result };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function createProjectAction(name: string): Promise<ActionResult<{ slug: string }>> {
  return attempt(async (userId) => {
    const project = await createProject(userId, String(name));
    return { slug: project.slug };
  });
}

export async function deleteProjectAction(id: string): Promise<ActionResult> {
  return attempt(async (userId) => {
    await deleteManualProject(userId, id);
    return null;
  });
}

export async function createTokenAction(name: string): Promise<ActionResult<{ token: string; view: TokenView }>> {
  return attempt((userId) => createToken(userId, String(name)));
}

export async function revokeTokenAction(id: string): Promise<ActionResult> {
  return attempt(async (userId) => {
    await revokeToken(userId, id);
    return null;
  });
}
