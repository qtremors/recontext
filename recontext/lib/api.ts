import { AppError } from "@/lib/errors";
import { verifyToken } from "@/lib/services/tokens";

type Handler<C> = (request: Request, userId: string, context: C) => Promise<Response>;

export function bearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  const match = header ? /^Bearer\s+(\S+)$/i.exec(header) : null;
  return match ? match[1] : null;
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function errorResponse(error: unknown): Response {
  if (error instanceof AppError) return json({ error: { code: error.code, message: error.message } }, error.status);
  console.error(error);
  return json({ error: { code: "internal", message: "Internal error." } }, 500);
}

/** Wraps a route handler with API token auth and uniform JSON errors. */
export function withApiAuth<C = unknown>(handler: Handler<C>) {
  return async (request: Request, context: C): Promise<Response> => {
    try {
      const owner = await verifyToken(bearerToken(request));
      if (!owner) {
        return json({ error: { code: "unauthorized", message: "Send a valid API token as a Bearer token." } }, 401);
      }
      return await handler(request, owner.userId, context);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

/** Reads a JSON object body, or throws a 400. */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json();
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    // Fall through to the error below.
  }
  throw new AppError("bad_request", "Send a JSON object body.");
}

export function optionalString(body: Record<string, unknown>, key: string): string | undefined {
  const value = body[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new AppError("bad_request", `${key} must be a string.`);
  return value;
}
