<p align="center">
  <img src="recontext/public/recontext.svg" alt="ReConText Logo" width="120"/>
</p>

<h1 align="center">ReConText</h1>

<p align="center">
  Project ideas, filed by <code>/name</code>, handed to your agents over MCP.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" alt="Next.js">
  <img src="https://img.shields.io/badge/React-19-blue?logo=react" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-5-blue?logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/Neon-Postgres-00e599?logo=postgresql&logoColor=white" alt="Neon Postgres">
  <img src="https://img.shields.io/badge/MCP-Server-6b4fbb" alt="MCP Server">
  <img src="https://img.shields.io/badge/License-TSL-red" alt="License">
</p>

> [!NOTE]
> **Personal project.** Sign-in is limited to the GitHub logins in `ALLOWED_GITHUB_USERS`.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 💬 **Chat Capture** | Type `/arcile fix the path bar` and it lands in that project. No prefix goes to the current thread or the Inbox. |
| ⌨️ **Slash Completion** | `/` lists your projects with fuzzy matching. Arrows, Enter or Tab to pick. |
| 🐙 **GitHub Repos As Projects** | Sign in with GitHub. Repos sync on first visit and every 6 hours after. |
| 🗂️ **Kanban Board** | Open, In Progress, Done and Dropped columns per project or across all of them. Drag cards or use quick actions. |
| ✅ **Track, Don't Delete** | Start, finish or drop ideas instead of deleting them. Reopen, edit, move or copy any idea. |
| 🤖 **MCP Server** | Agents list projects, read, search, add, start, close and delete ideas at `/api/mcp`. |
| 🔌 **REST API** | The same operations over `/api/v1` for scripts and the Android app. |
| 🔍 **Search** | Full-text and substring search across every project. |
| ↩️ **Instant With Undo** | Ideas and actions show at once; anything that leaves the view can be undone in place. Swipe an idea to mark it done. |
| 🧭 **Jump Anywhere** | `Ctrl K` switches projects; `/` anywhere starts an idea. |
| 📱 **Phone First** | Bottom navigation on phones, a rail on tablets, a project pane on large screens. Installs like an app and adds **Share to ReConText** on Android. |

---

## 🚀 Quick Start

```bash
git clone https://github.com/qtremors/recontext.git
cd recontext/recontext
npm install

cp .env.example .env.local   # fill in Neon, GitHub and auth values
npx drizzle-kit migrate      # create the tables (reads DATABASE_URL from .env.local)
npm run dev
```

Visit **http://localhost:3000**. Setup for Neon, the GitHub App and Vercel is in [DEVELOPMENT.md](DEVELOPMENT.md#setup).

---

## 🤖 Connect An Agent

Create a token in **Settings → Agent Access**, then:

```bash
claude mcp add --transport http --scope user recontext https://<your-app>/api/mcp \
  --header "Authorization: Bearer rct_..."
```

| Tool | Does |
|------|------|
| `list_projects` | Projects with open idea counts |
| `get_ideas` | Ideas for a project, the Inbox, or everything |
| `search_ideas` | Text search across ideas |
| `add_idea` | Save an idea to a project or the Inbox |
| `update_idea` | Start, finish, drop or reopen; move; edit |
| `delete_idea` | Delete for good, only when asked |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Web** | Next.js 16 App Router, React 19, Tailwind CSS 4, Roboto Flex |
| **Data** | Neon Postgres, Drizzle ORM |
| **Auth** | Better Auth with GitHub |
| **Agents** | MCP over Streamable HTTP via `mcp-handler` |
| **Hosting** | Vercel |

---

## 📁 Project Structure

```
recontext/
├── recontext/            # Next.js app (Vercel root directory)
│   ├── app/              # Pages, server actions, REST and MCP routes
│   ├── components/       # Shell, thread, composer, settings UI
│   ├── lib/              # Auth, database, capture parsing, services
│   ├── drizzle/          # SQL migrations
│   └── tests/            # Node test runner tests
├── DEVELOPMENT.md
├── CHANGELOG.md
├── TASKS.md
├── LICENSE.md
└── README.md
```

---

## 📚 Documentation

| Document | Description |
|----------|-------------|
| [DEVELOPMENT.md](DEVELOPMENT.md) | Architecture, setup, API and MCP reference |
| [CHANGELOG.md](CHANGELOG.md) | Version history |
| [TASKS.md](TASKS.md) | Backlog |
| [LICENSE.md](LICENSE.md) | License terms and attribution |

---

## 📄 License

**Tremors Source License (TSL) Version 2.0** - Source-available license allowing viewing, forking, and derivative works with **mandatory attribution**. Commercial use requires written permission.

See [LICENSE.md](LICENSE.md) for full terms.

---

<p align="center">
  Made with ❤️ by <a href="https://github.com/qtremors">Tremors</a>
</p>
