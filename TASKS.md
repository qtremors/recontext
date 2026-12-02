# ReConText Task Backlog

> **Project:** ReConText  
> **Version:** 0.0.3  
> **Last Updated:** 2026-12-02

---

## Setup

- [ ] **SETUP-0001 - Provision Neon, GitHub App and Vercel**
  - **Change:** Create the Neon database, run `drizzle-kit migrate`, create and install the GitHub App, set the Vercel root directory to `recontext` and the environment variables (see DEVELOPMENT.md → Setup).
- [ ] **SETUP-0002 - Verify Against a Live Database**
  - **Current:** Typecheck, lint, unit tests, the production build and the API and MCP auth gates are verified. Sign-in, repo sync, capture and MCP tool calls have not run against a real database.
  - **Change:** Run the full flow once deployed and fix anything it turns up.

## Android

- [ ] **FEAT-0001 - Android Capture App**
  - **Change:** Compose app in `recontext-app/` with chat capture, `/` completion, a share target and an offline outbox, using `/api/v1`.
- [ ] **FEAT-0002 - App Sign-In Without Pasting Tokens**
  - **Current:** The REST API only accepts tokens created in Settings.
  - **Change:** Sign in through Custom Tabs and hand a token back to the app via a deep link.

## Web

- [ ] **FEAT-0003 - Load Older Ideas**
  - **Current:** Threads show the latest 200 ideas.
  - **Change:** Page back with the `before` cursor the API already supports.
- [ ] **FEAT-0004 - Installable Web App**
  - **Change:** Manifest and icons so the site can be added to the home screen.
- [ ] **FEAT-0005 - MCP OAuth**
  - **Current:** MCP uses bearer tokens, which Claude Code supports through headers.
  - **Change:** OAuth so claude.ai can add it as a connector.
