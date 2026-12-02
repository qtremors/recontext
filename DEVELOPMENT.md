# ReConText Developer Guide

How ReConText is built, how to set it up, and the rules the code follows.

**Version:** 0.0.3 | **Last Updated:** 2026-12-02

---

## Contents

- [Overview](#overview)
- [Setup](#setup)
- [Structure](#structure)
- [Data Model](#data-model)
- [Auth](#auth)
- [Repo Sync](#repo-sync)
- [Capture Syntax](#capture-syntax)
- [REST API](#rest-api)
- [MCP Server](#mcp-server)
- [Rules the Code Follows](#rules-the-code-follows)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)

---

## Overview

One Next.js app on Vercel serves the web UI, the REST API for the Android app, and the MCP endpoint for agents. All three call the same service layer in `lib/services`, which owns every database query.

```mermaid
graph TD
    A["Web UI (server components)"] -->|server actions| S["lib/services"]
    B["Android / scripts"] -->|"/api/v1 + API token"| S
    C["Agents"] -->|"/api/mcp + API token"| S
    S --> D["Drizzle (neon-http)"]
    D --> N[("Neon Postgres")]
    S -->|repo list| G["GitHub API"]
```

| Area | Version |
|------|---------|
| Next.js / React | 16.1 / 19.2 (React Compiler on) |
| Database | Neon Postgres, `@neondatabase/serverless` HTTP driver, Drizzle ORM 0.45 |
| Auth | Better Auth 1.7, GitHub provider |
| MCP | `mcp-handler` 2.5 on `@modelcontextprotocol/server` 2.4 |
| Styling | Tailwind CSS 4, `lucide-react` icons |
| Tests | Node's built-in test runner (`node --test`, native TypeScript) |

## Setup

### 1. Neon

Create a Neon project, or add the Neon integration in Vercel with the env prefix `DATABASE`, which fills in `DATABASE_URL`. Leave per-deployment database branches off: deploys don't run migrations. Put `DATABASE_URL` in `recontext/.env.local`, then run migrations from `recontext/`:

```bash
npx drizzle-kit migrate
```

`drizzle.config.ts` loads `.env.local` itself; without the file it uses the shell environment.

### 2. GitHub App

GitHub → Settings → Developer settings → GitHub Apps → New GitHub App.

| Field | Value |
|-------|-------|
| Callback URLs | `https://<app>/api/auth/callback/github` and `http://localhost:3000/api/auth/callback/github` |
| Request user authorization during installation | Off (sign-in starts from the app, which sets the OAuth state) |
| Webhook | Off |
| Repository permissions → Metadata | Read-only |
| Account permissions → Email addresses | Read-only |
| Where can this app be installed | Only on this account |

Generate a client secret, then **install the app** on your account with access to **all repositories**. Repo listing only returns repos the app is installed on. A classic OAuth App also works, but it only sees private repos with the broad `repo` scope, so the GitHub App is preferred.

### 3. Environment

Copy `recontext/.env.example` to `.env.local` and fill it in. On Vercel, set the same variables and set the project's **Root Directory** to `recontext`.

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Neon connection string |
| `BETTER_AUTH_SECRET` | Session signing secret, 32+ random characters |
| `BETTER_AUTH_URL` | Public URL, no trailing slash |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | GitHub App credentials |
| `ALLOWED_GITHUB_USERS` | Comma-separated logins allowed to sign in |

Nothing reads these at import time, so `next build` works without them.

## Structure

```text
recontext/
  app/
    (app)/layout.tsx        Signed-in shell; schedules background repo sync with after()
    (app)/inbox, p/[slug]   Threads (Inbox and one per project)
    (app)/search, settings
    actions.ts              Server actions for every UI mutation
    api/auth/[...all]       Better Auth handler
    api/v1/...              REST API
    api/mcp                 MCP endpoint
  components/               Client UI: Shell, Thread, IdeaList, IdeaItem, Composer, settings controls
  lib/
    capture.ts              Pure parsing: /slug, slugs, completion ranking, linkify (no imports)
    db/schema.ts            Drizzle schema (auth + app tables)
    services/               ideas, projects, github, tokens
    auth.ts, session.ts     Better Auth instance and per-request user
    api.ts                  Token auth and JSON helpers for REST routes
  drizzle/                  Generated SQL migrations
  tests/                    node:test suites
```

## Data Model

| Table | Holds |
|-------|-------|
| `user`, `session`, `account`, `verification` | Better Auth tables. `user` adds `github_login` and `repos_synced_at`. |
| `projects` | One per repo (`github_repo_id` set) or manual project (null). Unique `(user_id, slug)` and `(user_id, github_repo_id)`. |
| `ideas` | `project_id` null means Inbox. `status` is `open`, `done` or `dropped`; `closed_at` is set when it leaves `open`. `search` is a generated `tsvector` with a GIN index. |
| `api_tokens` | SHA-256 of each token plus a display prefix. Plain tokens are shown once and never stored. |

Deleting a project sets its ideas' `project_id` to null, moving them to the Inbox.

Change the schema in `lib/db/schema.ts`, then run `npm run db:generate` and commit the new file in `drizzle/`.

## Auth

- **Web:** Better Auth sessions (cookie). `requireUser()` in `lib/session.ts` guards every page and server action.
- **Allow list:** `databaseHooks.user.create.before` rejects logins outside `ALLOWED_GITHUB_USERS`. `session.create.before` re-checks on every sign-in, so removing a login locks it out.
- **API and MCP:** `Authorization: Bearer rct_...` tokens from Settings, checked by `verifyToken()`. `last_used_at` is written at most every 5 minutes.

## Repo Sync

`syncRepos()` in `lib/services/github.ts`:

1. Gets a fresh GitHub token through Better Auth's `getAccessToken`, which refreshes expired GitHub App tokens.
2. Pages through `GET /user/repos` (100 per page, up to 20 pages).
3. Upserts projects by `(user_id, github_repo_id)`. Existing projects **keep their slug** even if the repo is renamed. New repos get `name`, then `owner-name`, then `owner-name-2`.
4. Flags repos it no longer sees as `missing` instead of deleting them.

It runs from **Sync Now** in Settings and in the background (`after()`) on any page load when the last sync is older than 6 hours.

## Capture Syntax

`parseCapture()` in `lib/capture.ts`:

| Input | Result |
|-------|--------|
| `/arcile fix the path bar` | Project `arcile`, body `fix the path bar` |
| `fix the path bar` | The thread it was typed in (Inbox on `/inbox`) |
| `/inbox some thought` | Inbox, from any thread |
| `/usr/bin is odd` | No slug (the token must be followed by whitespace or the end) |
| `/unknown idea` | Rejected with "No project called /unknown" |

Slugs are lowercase `[a-z0-9._-]`. `inbox`, `settings`, `api` and `new` are reserved.

## REST API

All routes take `Authorization: Bearer <token>` and return JSON. Errors are `{ "error": { "code", "message" } }`.

| Method | Path | Body / Query |
|--------|------|--------------|
| GET | `/api/v1/projects` | Returns `inbox.openCount` and `projects[]` |
| POST | `/api/v1/projects` | `{ "name", "description"? }` |
| GET | `/api/v1/ideas` | `project` (slug or `inbox`, omit for all), `status` (`open` default, `done`, `dropped`, `all`), `q`, `limit` (max 500), `before` (ISO) |
| POST | `/api/v1/ideas` | `{ "text": "/slug idea" }` or `{ "project": "slug", "body": "idea" }` |
| GET | `/api/v1/ideas/:id` | |
| PATCH | `/api/v1/ideas/:id` | `{ "status"?, "project"?, "body"? }` |
| DELETE | `/api/v1/ideas/:id` | 204 |

## MCP Server

`/api/mcp` speaks Streamable HTTP (stateless) through `mcp-handler`, wrapped in `withMcpAuth` with `required: true`. The token's user id travels in `authInfo.extra.userId`, and each tool reads it from `ctx.http.authInfo`.

| Tool | Input |
|------|-------|
| `list_projects` | `only_with_ideas?` |
| `get_ideas` | `project?`, `status?` (default `open`), `limit?` |
| `search_ideas` | `query`, `project?`, `status?` (default `all`), `limit?` |
| `add_idea` | `body`, `project?` (omit for Inbox) |
| `update_idea` | `id`, `status?`, `project?`, `body?` |

`AppError` messages come back as tool errors (`isError: true`), so an agent sees "No project called /x" rather than a protocol failure.

## Rules the Code Follows

- **Every query is scoped by the signed-in user's id.** Server actions take ids or slugs from the client but always pair them with `requireUser().id`. Project slugs from clients are resolved through `resolveProjectId()`, never trusted as ids.
- **Services throw `AppError` for anything the user should read.** Other errors are logged and shown as a generic message.
- **No env access at import time.** `db()` and `auth()` are lazy, and `currentUser()` reads `headers()` before touching auth so pages stay dynamic during build.
- **`lib/capture.ts` stays pure.** No imports, so tests run it directly with Node.
- **Local times render only after hydration** (`RelativeTime` uses `useSyncExternalStore`), so the server's timezone never causes a hydration mismatch.

## Testing

From `recontext/`:

| Command | Checks |
|---------|--------|
| `npm test` | `tests/*.test.ts` with `node --test` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint with Next and React Compiler rules |
| `npm run build` | Production build |

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Sign-in returns to `/?error=signin` | Add your login to `ALLOWED_GITHUB_USERS`, and check the callback URL matches `BETTER_AUTH_URL`. |
| "email not found" during sign-in | Give the GitHub App the **Email addresses: read-only** account permission. |
| Private repos missing | Install the GitHub App on your account with all repositories, then **Sync Now**. |
| "GitHub access expired" | Sign out and sign in again to get a new refresh token. |
| `Missing environment variable` at runtime | Set it in `.env.local` or the Vercel project. |
| MCP client gets 401 | Send the token as `Authorization: Bearer rct_...`, and check it isn't revoked. |
