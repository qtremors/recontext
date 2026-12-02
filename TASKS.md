# ReConText Task Backlog

> **Project:** ReConText  
> **Version:** 0.0.5  
> **Last Updated:** 2026-12-02

---

## Setup

- [x] **SETUP-0001 - Provision Neon, GitHub App and Vercel**
  - **Change:** Create the Neon database, run `drizzle-kit migrate`, create and install the GitHub App, set the Vercel root directory to `recontext` and the environment variables (see DEVELOPMENT.md → Setup).
- [ ] **SETUP-0002 - Verify Against a Live Database**
  - **Current:** Sign-in, repo sync and capture ran locally against Neon. MCP tool calls and the deployed site have not been tried.
  - **Change:** Connect an agent to the deployed site and run each tool once.

## Android

- [ ] **FEAT-0001 - Android Capture App**
  - **Change:** Compose app in `recontext-app/` with chat capture, `/` completion, a share target and an offline outbox, using `/api/v1`.
- [ ] **FEAT-0002 - App Sign-In Without Pasting Tokens**
  - **Current:** The REST API only accepts tokens created in Settings.
  - **Change:** Sign in through Custom Tabs and hand a token back to the app via a deep link.

## Web

- [x] **FEAT-0003 - Load Older Ideas**
  - **Change:** Load Older pages back 100 ideas at a time with the `before` cursor.
- [x] **FEAT-0004 - Installable Web App**
  - **Change:** Manifest, icons and a share target so the site installs and receives shared text.
- [ ] **FEAT-0005 - MCP OAuth**
  - **Current:** MCP uses bearer tokens, which Claude Code supports through headers.
  - **Change:** OAuth so claude.ai can add it as a connector.
