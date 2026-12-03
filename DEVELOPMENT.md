# ReConText Developer Guide

How ReConText is built, how to set it up, and the rules the code follows.

**Version:** 0.0.6 | **Last Updated:** 2026-12-03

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
- [UI](#ui)
- [Rules the Code Follows](#rules-the-code-follows)
- [Testing](#testing)
- [Website](#website)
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

Repository root: `recontext/` is the web app (Vercel root directory), `docs/` is the GitHub Pages website, and `README.md`, `DEVELOPMENT.md`, `CHANGELOG.md`, `TASKS.md`, `PRIVACY.md` and `LICENSE.md` sit beside them. The tree below is the web app.

```text
recontext/
  app/
    (app)/layout.tsx        Signed-in shell (sidebar, drawer, Ctrl K palette, background repo sync)
    (app)/inbox, p/[slug]   Threads (Inbox and one per project)
    (app)/board             Kanban across every project
    (app)/projects          Projects screen for phones and tablets
    (app)/search, settings, share
    (app)/*/loading.tsx     Page-shaped placeholders (components/Skeletons.tsx), one per route
    (app)/template, error   Fade between screens; retry screen
    manifest.ts, icon.svg   Install manifest with share target; favicon
    actions.ts              Server actions for every UI mutation
    api/auth/[...all]       Better Auth handler
    api/v1/...              REST API
    api/mcp                 MCP endpoint
  components/
    ui.tsx                  Shared pieces: Button, IconButton, Sheet, ConfirmDialog, Segmented, EmptyState, IconBadge
    Shell.tsx               Adaptive navigation: bottom bar, rail, project pane
    ProjectList.tsx         Filterable project list (pane and Projects screen)
    TopBar.tsx              Screen headers with back arrow and large title
    Thread.tsx, Feed.tsx    Thread screen (list or board); optimistic list with undo lines
    Board.tsx               Kanban columns, drag and drop, quick actions, add field
    ideaKit.tsx             Shared list state, idea text and the idea action sheet
    Composer.tsx            Input with / completion and destination picker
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
| `ideas` | `project_id` null means Inbox. `status` is `open`, `in_progress`, `done` or `dropped` (see `lib/status.ts`); `closed_at` is set for `done` and `dropped`. "Active" means open plus in progress. `search` is a generated `tsvector` with a GIN index. |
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

It runs from **Sync** in Settings, and from the browser after a page shows when the session says the last sync is older than 6 hours (`autoSyncAction`, which re-checks the database). The sidebar refreshes itself when the sync changes anything.

## Capture Syntax

`parseCapture()` in `lib/capture.ts`:

| Input | Result |
|-------|--------|
| `/website fix the footer links` | Project `website`, body `fix the footer links` |
| `fix the footer links` | The thread it was typed in (Inbox on `/inbox`) |
| `/inbox some thought` | Inbox, from any thread |
| `/usr/bin is odd` | No slug (the token must be followed by whitespace or the end) |
| `/unknown idea` | Rejected with "No project called /unknown" |

Slugs are lowercase `[a-z0-9._-]`. `inbox`, `settings`, `api` and `new` are reserved.

## REST API

All routes take `Authorization: Bearer <token>` and return JSON. Errors are `{ "error": { "code", "message" } }`.

| Method | Path | Body / Query |
|--------|------|--------------|
| GET | `/api/v1/projects` | Returns `inbox.activeCount` and `projects[]` with `activeCount`, `openCount`, `inProgressCount` |
| POST | `/api/v1/projects` | `{ "name", "description"? }` |
| GET | `/api/v1/ideas` | `project` (slug or `inbox`, omit for all), `status` (`active` default, `open`, `in_progress`, `done`, `dropped`, `all`), `q`, `limit` (max 500), `before` (ISO) |
| POST | `/api/v1/ideas` | `{ "text": "/slug idea" }` or `{ "project": "slug", "body": "idea" }` |
| GET | `/api/v1/ideas/:id` | |
| PATCH | `/api/v1/ideas/:id` | `{ "status"?, "project"?, "body"? }` |
| DELETE | `/api/v1/ideas/:id` | 204 |

## MCP Server

`/api/mcp` speaks Streamable HTTP (stateless) through `mcp-handler`, wrapped in `withMcpAuth` with `required: true`. The token's user id travels in `authInfo.extra.userId`, and each tool reads it from `ctx.http.authInfo`.

| Tool | Input |
|------|-------|
| `list_projects` | `only_with_ideas?` |
| `get_ideas` | `project?`, `status?` (default `active`), `limit?` |
| `search_ideas` | `query`, `project?`, `status?` (default `all`), `limit?` |
| `add_idea` | `body`, `project?` (omit for Inbox) |
| `update_idea` | `id`, `status?` (`open`, `in_progress`, `done`, `dropped`), `project?`, `body?` |
| `delete_idea` | `id`. Marked destructive; the description tells agents to close ideas instead unless asked to delete. |

`AppError` messages come back as tool errors (`isError: true`), so an agent sees "No project called /x" rather than a protocol failure.

## UI

- **Theme:** pure black only. Accent roles are generated with Material Color Utilities (`SchemeTonalSpot`, dark) from the logo blue `#2F6FE4`; rows step up through `#141414`, `#1A1A1A` and `#262626`. Tokens live in `app/globals.css` and map to Tailwind colors (`bg-row`, `text-faint`, `bg-primary-container`...).
- **Font:** Roboto Flex through `next/font`, downloaded at build time and served from the app.
- **Shapes:** pill buttons that tighten with a spring when pressed (`.press`), 16px fields (16px text on phones so iOS doesn't zoom), 24px connected groups with 2px gaps (`.group-connected`), 28px sheets.
- **Motion:** two damped springs sampled into CSS `linear()` (`--spring`, `--spring-fast`). `prefers-reduced-motion` turns animation off.
- **Navigation (M3 adaptive):** below 768px a bottom navigation bar (Inbox, Projects, Board, Search, Settings); from 768px a navigation rail; from 1024px the rail plus the project list pane. Project threads and the share form are detail screens: on phones they hide the bar and show a back arrow to Projects. The bar also hides while any field has focus (`.hide-when-typing`), so the keyboard and composer get the room. Content is capped at `max-w-4xl`; safe-area insets pad the bars, rail and composer.
- **Sheets:** `Sheet` wraps `<dialog>`: a bottom sheet on phones, a dialog on wider screens. Menus, pickers, edits and confirmations all use it; there are no toasts.
- **Optimistic feed:** `Feed` applies every change with `useOptimistic`. New ideas get a client UUID, so the optimistic bubble and the saved row are the same element. An idea that leaves the current filter becomes an Undo line for 8 seconds. Touch screens open actions with a tap; pointer screens get a hover toolbar and right-click.
- **Loading:** each route has its own placeholder with the real top bar. Spinners are `LoadingIndicator`: one 60-point polygon morphing through expressive outlines with the Web Animations API while it turns; still under Reduce Motion.
- **Top bars:** `TopBar large` shows a big title that folds into the bar once it slides under it (IntersectionObserver). Thread titles open the project switcher.
- **Touch:** bubbles swipe sideways to toggle done (pointer events, `touch-action: pan-y`, transforms set directly), tighten while pressed (`.press-touch`), and `lib/haptics.ts` vibrates on send, done, undo and delete unless Reduce Motion is on.
- **Paging:** threads show the latest 200 and page back 100 at a time with `olderIdeasAction`, restoring the scroll position.
- **Board:** `?view=board` on a thread, or `/board` for everything. Columns are Open, In Progress and Done, with Dropped behind a switch. On phones and tablets a connected column switcher follows the swipe position, and columns snap one at a time. Cards drag between columns (HTML drag and drop), and each card has a quick action (Start, Mark Done or Reopen) plus the shared action sheet, so touch and keyboard work without dragging. The board loads every active idea and the latest 60 done and dropped ones (`boardIdeas`).
- **Statuses:** `lib/status.ts` holds the statuses, filters and labels with no imports, so the schema, services, MCP tools and client components share one definition.
- **Share target:** Android's share sheet opens `/share` with the text filled in. Nothing saves until you press Save, so a crafted link can't add ideas.
- **Logo:** `public/recontext.svg` (500×500) and the tighter `app/icon.svg` favicon are hand-built vectors; `icon-512.png` and `apple-icon.png` are renders of them.

## Rules the Code Follows

- **Sessions come from a signed cookie cache** (5 minutes), so most requests skip the session query. Allow-list removal still applies at the next sign-in.
- **Client components import only types from `lib/services`.** Shared constants live in `lib/capture.ts`, which has no imports, so database code never reaches the browser bundle.
- **Saving with a client id is idempotent** (`on conflict do nothing`, then return the saved idea), so a retried send succeeds.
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

## Website

`docs/` is the project website, served by GitHub Pages (Settings, Pages, branch `main`, folder `/docs`). It is plain HTML, CSS and JavaScript with no build step.

| File | Holds |
|------|-------|
| `index.html` | The page, with an inline Lucide icon sprite |
| `styles.css` | The app's pure black tokens and springs; phone first, hover effects only where hovering exists |
| `scripts.js` | Reveal on scroll (everything shows after a timeout), expressive shapes, copy button, GitHub stats |
| `assets/` | Logo, social image (`recontext-feature.png`), developer avatar, and Roboto Flex with its OFL license |

- **Only GitHub is contacted:** the repo API for stars and forks, the releases API for download counts, and the raw `recontext/package.json` on `main` for the version when there are no releases.
- **Download stats and the APK button** stay hidden or disabled until a release exists; a release with an `.apk` asset turns the Android button into a direct download.
- **No screenshots yet:** the hero uses the logo and expressive shapes. Add real device captures as lossless WebP when they exist.
- Preview locally with `python -m http.server` from `docs/`; opening the file directly skips the stylesheet in some previews.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Sign-in returns to `/?error=signin` | Add your login to `ALLOWED_GITHUB_USERS`, and check the callback URL matches `BETTER_AUTH_URL`. |
| "email not found" during sign-in | Give the GitHub App the **Email addresses: read-only** account permission. |
| Private repos missing | Install the GitHub App on your account with all repositories, then **Sync Now**. |
| "GitHub access expired" | Sign out and sign in again to get a new refresh token. |
| `Missing environment variable` at runtime | Set it in `.env.local` or the Vercel project. |
| MCP client gets 401 | Send the token as `Authorization: Bearer rct_...`, and check it isn't revoked. |
