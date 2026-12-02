import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { allowedGithubLogins, requireEnv } from "@/lib/env";

function createAuth() {
  return betterAuth({
    database: drizzleAdapter(db(), {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    user: {
      additionalFields: {
        // `input: true` is required: Better Auth drops mapProfileToUser values for `input: false`
        // fields. The update hook below keeps clients from setting it through /update-user.
        githubLogin: { type: "string", required: false, input: true },
        reposSyncedAt: { type: "date", required: false, input: false },
      },
    },
    socialProviders: {
      github: {
        clientId: requireEnv("GITHUB_CLIENT_ID"),
        clientSecret: requireEnv("GITHUB_CLIENT_SECRET"),
        overrideUserInfoOnSignIn: true,
        mapProfileToUser: (profile) => ({ githubLogin: profile.login }),
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 60,
      updateAge: 60 * 60 * 24,
      // Signed session copy in a cookie: most requests skip the session lookup in the database.
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    databaseHooks: {
      user: {
        create: {
          // Only logins in ALLOWED_GITHUB_USERS get an account.
          before: async (user, context) => isOAuthCallback(context?.path) && isAllowed(user.githubLogin),
        },
        update: {
          // Only GitHub's profile may change the login; a client could otherwise claim an allowed one.
          before: async (data, context) => {
            if (!("githubLogin" in data) || isOAuthCallback(context?.path)) return;
            const rest = { ...data };
            delete rest.githubLogin;
            return { data: rest };
          },
        },
      },
      session: {
        create: {
          // Re-checked on every sign-in, so removing a login from the list locks it out.
          before: async (session) => {
            const [row] = await db()
              .select({ login: schema.user.githubLogin })
              .from(schema.user)
              .where(eq(schema.user.id, session.userId))
              .limit(1);
            return isAllowed(row?.login);
          },
        },
      },
    },
  });
}

function isOAuthCallback(path: string | undefined): boolean {
  return path?.startsWith("/callback") ?? false;
}

function isAllowed(login: unknown): boolean {
  return typeof login === "string" && allowedGithubLogins().has(login.toLowerCase());
}

type Auth = ReturnType<typeof createAuth>;
let instance: Auth | undefined;

/** Lazily built so `next build` works without secrets in the environment. */
export function auth(): Auth {
  instance ??= createAuth();
  return instance;
}

export type SessionUser = Auth["$Infer"]["Session"]["user"];
