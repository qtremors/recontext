<p align="center">
  <img src="docs/assets/recontext.svg" alt="ReConText Logo" width="120"/>
</p>

<h1 align="center"><a href="https://qtremors.github.io/recontext/">ReConText</a></h1>

<p align="center">
  Project ideas, filed by <code>/name</code>, handed to your agents over MCP.
</p>

<p align="center">
  <a href="https://re-context.vercel.app"><img src="https://img.shields.io/badge/Open%20App-Web-b0c6ff?logo=vercel&logoColor=black" alt="Open App" height="32"></a>
</p>

<p align="center">
  <a href="https://github.com/qtremors/recontext/stargazers"><img src="https://img.shields.io/github/stars/qtremors/recontext?color=2e4578" alt="Stars"></a>
  <a href="https://github.com/qtremors/recontext/forks"><img src="https://img.shields.io/github/forks/qtremors/recontext?color=404659" alt="Forks"></a>
  <img src="https://img.shields.io/github/package-json/v/qtremors/recontext?filename=recontext%2Fpackage.json&label=version&color=593d5a" alt="Version">
  <img src="https://img.shields.io/badge/License-TSL-red" alt="License">
</p>

> [!NOTE]
> **Personal and self-hosted:** each deployment signs in only the GitHub logins in `ALLOWED_GITHUB_USERS`, and ideas live in that deployment's own database.

## Why ReConText

Ideas for projects show up at random times, usually on a phone. Dropping them into a self-chat means scrolling, copying, pasting and deleting later. ReConText files each idea under its repo the moment you type it, tracks it on a board, and lets your coding agents read and close it over MCP.

## Use It

Open the [web app](https://re-context.vercel.app) and sign in with GitHub. On Android, install it from Chrome's menu to get an app icon and **Share to ReConText** in the share sheet. An Android app is planned.

To run your own deployment, follow [Setup](DEVELOPMENT.md#setup) in the developer guide.

## Features

- **Capture by name:** Type `/website fix the footer links` and it files under that project. Without a `/name`, it stays in the thread you are in or the Inbox.
- **Repos are projects:** GitHub sign-in syncs your repos, private ones included, on first visit and every 6 hours.
- **Kanban board:** Open, In Progress, Done and Dropped, per project or across all of them. Drag cards or use their quick actions.
- **Track, don't delete:** Start, finish, drop or reopen ideas. Edit, move or copy any of them, and undo moves in place.
- **Agents over MCP:** Agents list projects, read, search, add, start, close and, when asked, delete ideas.
- **REST API:** The same actions over `/api/v1` for scripts and the upcoming Android app.
- **Phone first:** Bottom navigation, swipe to mark done, haptics, and a layout that adapts to tablets and desktops.
- **Fast:** Every action shows at once, `Ctrl K` jumps to any project, and `/` anywhere starts an idea.

## Connect An Agent

Create a token in **Settings, Agent Access**, then:

```bash
claude mcp add --transport http --scope user recontext https://<your-app>/api/mcp \
  --header "Authorization: Bearer rct_..."
```

| Tool | Does |
|------|------|
| `list_projects` | Projects with active idea counts |
| `get_ideas` | Ideas for a project, the Inbox, or everything |
| `search_ideas` | Text search across ideas |
| `add_idea` | Save an idea to a project or the Inbox |
| `update_idea` | Start, finish, drop or reopen; move; edit |
| `delete_idea` | Delete for good, only when asked |

## Community And Support

- Report bugs or request features through [GitHub Issues](https://github.com/qtremors/recontext/issues).
- Review changes in the [changelog](CHANGELOG.md).
- Read the [privacy policy](PRIVACY.md).

## Credits

ReConText is built by [Tremors](https://github.com/qtremors). Thanks to the maintainers of:

- [Next.js](https://nextjs.org/), [React](https://react.dev/) and [Tailwind CSS](https://tailwindcss.com/)
- [Drizzle ORM](https://orm.drizzle.team/) and the [Neon serverless driver](https://github.com/neondatabase/serverless)
- [Better Auth](https://www.better-auth.com/)
- The [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk), [mcp-handler](https://github.com/vercel/mcp-handler) and [Zod](https://zod.dev/)
- [Lucide](https://lucide.dev/), [clsx](https://github.com/lukeed/clsx) and [tailwind-merge](https://github.com/dcastil/tailwind-merge)
- [Roboto Flex](https://github.com/googlefonts/roboto-flex) for the app and website type

Each project remains the property of its respective authors and is used under its own license.

## For Developers

Architecture, setup, the data model, the REST API and MCP reference, and testing live in [DEVELOPMENT.md](DEVELOPMENT.md). Open work is tracked in [TASKS.md](TASKS.md).

## License

ReConText is source-available under the **Tremors Source License (TSL) Version 2.0**. Viewing, forking and derivative works require attribution; commercial use requires written permission.

Read [LICENSE.md](LICENSE.md) or the [web version](https://qtremors.github.io/license).

---

<p align="center">
  Made with ❤️ by <a href="https://github.com/qtremors">Tremors</a>
</p>
