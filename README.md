<p align="center">
  <img src="recontext/public/recontext.png" alt="ReConText Logo" width="120"/>
</p>

<h1 align="center"><a href="http://localhost:3000">ReConText</a></h1>

<p align="center">
  A personal knowledge base for developer cheat sheets and research notes.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" alt="Next.js">
  <img src="https://img.shields.io/badge/React-19-blue?logo=react" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-5-blue?logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind-4-cyan?logo=tailwindcss" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/License-TSL-red" alt="License">
</p>

> [!NOTE]
> **Personal Project** 🎯 I built this to consolidate my research notes and cheat sheets into a beautiful, accessible format.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🎨 **Premium Design** | Unified "Cosmic Night" theme with glassmorphism and subtle animations. |
| 📚 **MDX Support** | Write content in Markdown with React components (Tabs, Callouts). |
| 🧭 **Smart Navigation** | Auto-generated Table of Contents and Breadcrumbs. |
| 📱 **Responsive** | Fully optimized for mobile, tablet, and desktop. |
| ⚡ **Smart Content** | Drop markdown files and get auto-inferred titles, dates, difficulty, and reading time. |

---

## 🚀 Quick Start

```bash
# Clone and navigate
git clone https://github.com/qtremors/recontext.git
cd recontext

# Install dependencies
cd recontext
npm install

# Run the project
npm run dev
```

Visit **http://localhost:3000**

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 16, React 19, TypeScript |
| **Styling** | Tailwind CSS v4, Framer Motion |
| **Content** | MDX, next-mdx-remote, rehype-pretty-code |
| **Backend** | Static generation via file system |

---

## 📁 Project Structure

```
recontext/
├── content/              # Markdown content files
│   ├── python/           # Python related notes
│   └── django/           # Django related notes
├── recontext/            # Next.js Application source
│   ├── app/              # App Router pages
│   ├── components/       # UI & MDX Components
│   ├── lib/              # Utility functions (content parsing)
│   ├── scripts/          # Maintenance scripts
│   └── public/           # Static assets (logo)
├── Templates/            # Documentation templates
├── DEVELOPMENT.md        # Developer documentation
├── CHANGELOG.md          # Version history
├── LICENSE.md            # License terms
├── TASKS.md              # Project task tracker
└── README.md
```

---

## 📚 Documentation

| Document | Description |
|----------|-------------|
| [DEVELOPMENT.md](DEVELOPMENT.md) | Architecture, setup, component guide |
| [CHANGELOG.md](CHANGELOG.md) | Version history and release notes |
| [TASKS.md](TASKS.md) | Project task tracker and backlog |
| [LICENSE.md](LICENSE.md) | License terms and attribution |

---

## 📄 License

**Tremors Source License (TSL)** - Source-available license allowing viewing, forking, and derivative works with **mandatory attribution**. Commercial use requires written permission.

See [LICENSE.md](LICENSE.md) for full terms.

---

<p align="center">
  Made with ❤️ by <a href="https://github.com/qtremors">Tremors</a>
</p>