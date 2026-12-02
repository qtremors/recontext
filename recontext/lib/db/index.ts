import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { requireEnv } from "@/lib/env";
import * as schema from "./schema";

export type Db = NeonHttpDatabase<typeof schema>;

let instance: Db | undefined;

/** Lazily connects so `next build` works without DATABASE_URL set. */
export function db(): Db {
  instance ??= drizzle({ client: neon(requireEnv("DATABASE_URL")), schema });
  return instance;
}

export { schema };
