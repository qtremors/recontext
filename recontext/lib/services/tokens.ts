import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, isNull, lt, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { apiTokens, type ApiToken } from "@/lib/db/schema";
import { AppError } from "@/lib/errors";

const TOKEN_PREFIX = "rct_";
const MAX_TOKENS = 20;
/** lastUsedAt is written at most this often per token, to keep reads cheap. */
const TOUCH_INTERVAL_MS = 5 * 60 * 1000;

export type TokenView = Pick<ApiToken, "id" | "name" | "prefix" | "createdAt" | "lastUsedAt">;

function hash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function listTokens(userId: string): Promise<TokenView[]> {
  return db()
    .select({
      id: apiTokens.id,
      name: apiTokens.name,
      prefix: apiTokens.prefix,
      createdAt: apiTokens.createdAt,
      lastUsedAt: apiTokens.lastUsedAt,
    })
    .from(apiTokens)
    .where(eq(apiTokens.userId, userId))
    .orderBy(desc(apiTokens.createdAt));
}

/** Creates a token and returns its plain value. It is shown once; only the hash is stored. */
export async function createToken(userId: string, name: string): Promise<{ token: string; view: TokenView }> {
  const cleanName = name.trim().slice(0, 60);
  if (!cleanName) throw new AppError("bad_request", "Name the token, for example \"Claude Code\".");
  const existing = await listTokens(userId);
  if (existing.length >= MAX_TOKENS) throw new AppError("bad_request", `Revoke a token first. The limit is ${MAX_TOKENS}.`);

  const token = TOKEN_PREFIX + randomBytes(32).toString("base64url");
  const [view] = await db()
    .insert(apiTokens)
    .values({
      id: crypto.randomUUID(),
      userId,
      name: cleanName,
      tokenHash: hash(token),
      prefix: token.slice(0, TOKEN_PREFIX.length + 6),
    })
    .returning({
      id: apiTokens.id,
      name: apiTokens.name,
      prefix: apiTokens.prefix,
      createdAt: apiTokens.createdAt,
      lastUsedAt: apiTokens.lastUsedAt,
    });
  return { token, view };
}

export async function revokeToken(userId: string, id: string): Promise<void> {
  await db().delete(apiTokens).where(and(eq(apiTokens.userId, userId), eq(apiTokens.id, id)));
}

/** Returns the owner of a token, or null when it is unknown or malformed. */
export async function verifyToken(token: string | null | undefined): Promise<{ userId: string; tokenId: string } | null> {
  if (!token || !token.startsWith(TOKEN_PREFIX) || token.length > 100) return null;
  const [row] = await db()
    .select({ id: apiTokens.id, userId: apiTokens.userId })
    .from(apiTokens)
    .where(eq(apiTokens.tokenHash, hash(token)))
    .limit(1);
  if (!row) return null;

  const now = new Date();
  await db()
    .update(apiTokens)
    .set({ lastUsedAt: now })
    .where(
      and(
        eq(apiTokens.id, row.id),
        or(isNull(apiTokens.lastUsedAt), lt(apiTokens.lastUsedAt, new Date(now.getTime() - TOUCH_INTERVAL_MS))),
      ),
    );
  return { userId: row.userId, tokenId: row.id };
}
