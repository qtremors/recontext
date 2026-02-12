# ReConText - Developer Documentation

> Comprehensive documentation for developers working on ReConText.

**Version:** 0.1.0 | **Last Updated:** 2026-02-12

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Project Structure](#project-structure)
- [Configuration](#configuration)
- [Content Creation](#content-creation)
- [Key Components](#key-components)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)

---

## Architecture Overview

ReConText follows a **static-first MDX** architecture:

```
┌──────────────────────────────────────────────────────────────┐
│                     Content Layer                            │
│         Markdown files in /content (drop-in workflow)        │
└──────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│                    Processing Layer                          │
│     gray-matter (frontmatter) + next-mdx-remote (render)     │
│     rehype-pretty-code (syntax) + remark-gfm (tables)        │
└──────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│                   Presentation Layer                         │
│        Next.js 16 App Router + Tailwind v4 + Framer Motion   │
│        "Cosmic Night" theme with glassmorphism               │
└──────────────────────────────────────────────────────────────┘
```

### Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| File-system based content | No database needed — just drop `.md` files |
| Auto-inferred metadata | Reduces friction when adding notes (title, date, difficulty, reading time) |
| `next-mdx-remote` (RSC) | Server-side MDX rendering with custom React components |
| Tailwind v4 `@theme` tokens | Single source of truth for the design system |

---

## Project Structure

```
recontext/
├── content/                  # Raw markdown files (outside Next.js app)
│   ├── python/               # Topic collection
│   │   ├── python_beginner.md
│   │   ├── python_intermediate.md
│   │   ├── fastapi.md
│   │   └── features-showcase.md
│   └── django/
│       └── django_beginner.md
├── recontext/                # Next.js Application
│   ├── app/                  # App Router
│   │   ├── layout.tsx        # Root layout (Navbar, footer, metadata)
│   │   ├── page.tsx          # Home page (card grid + filter tabs)
│   │   ├── globals.css       # Tailwind theme + base styles
│   │   └── [collection]/     # Dynamic routes
│   │       ├── page.tsx      # Collection listing page
│   │       └── [slug]/
│   │           └── page.tsx  # Individual note page (MDX rendering)
│   ├── components/
│   │   ├── NoteCard.tsx      # Card component for home grid
│   │   ├── ui/               # Generic UI components
│   │   │   ├── Badge.tsx
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Navbar.tsx
│   │   │   └── Sidebar.tsx
│   │   └── mdx/              # MDX-specific components
│   │       ├── Callout.tsx   # Alert boxes (note, warning, danger, etc.)
│   │       ├── CodeTabs.tsx  # Tabbed code blocks
│   │       ├── Pre.tsx       # Enhanced code block with copy button
│   │       └── TableOfContents.tsx
│   ├── lib/
│   │   └── content.ts        # Content parsing & metadata inference
│   ├── scripts/
│   │   └── clean_content.js  # Strip legacy Jekyll tags from markdown
│   └── public/
│       └── recontext.png     # Logo / favicon
├── Templates/                # Documentation templates
├── README.md                 # User-facing documentation
├── DEVELOPMENT.md            # This file
├── CHANGELOG.md              # Version history
├── TASKS.md                  # Project task tracker
└── LICENSE.md                # License terms
```

---

## Configuration

### Next.js (`next.config.ts`)

| Setting | Value | Description |
|---------|-------|-------------|
| `reactCompiler` | `true` | Enables the React Compiler for automatic optimisation |

### TypeScript (`tsconfig.json`)

| Setting | Value | Description |
|---------|-------|-------------|
| `strict` | `true` | Full strict mode enabled |
| `paths.@/*` | `./*` | Alias for imports from the app root |

### Tailwind (`globals.css` `@theme`)

All design tokens are defined in `globals.css` under the `@theme` block — colours, fonts, borders. No `tailwind.config` file is used (Tailwind v4 CSS-first config).

---

## Content Creation

Content is located in the `content/` root directory (one level above the Next.js app).

### "Smart Content" Workflow

Drop Markdown files into any collection folder. Metadata is auto-inferred:

**Example:** File `content/python/fast-api-guide.md`
- **URL:** `/python/fast-api-guide`
- **Title:** "Fast Api Guide" (from slug)
- **Date:** File creation date
- **Difficulty:** Inferred from content keywords (Beginner/Intermediate/Advanced)
- **Reading Time:** Calculated from word count

### Overriding Metadata (Frontmatter)

Use YAML frontmatter for specific control:

```markdown
---
title: "The Ultimate FastAPI Guide"
date: "2024-01-01"
excerpt: "A custom summary for the card view."
difficulty: "Advanced"
---
```

### Adding a New Collection

Create a new folder inside `content/`. It becomes a collection automatically — no config changes needed.

---

## Key Components

### Content Library (`lib/content.ts`)

Core data layer that reads markdown files from the filesystem.

| Function | Description |
|----------|-------------|
| `getCollections()` | Returns all subdirectory names in `content/` |
| `getAllNotes()` | Returns all notes across all collections |
| `getNotes(collection)` | Returns all notes in a specific collection |
| `getNote(collection, slug)` | Returns a single note by collection and slug |
| `inferTitle(slug)` | Converts slug to title case |
| `inferDifficulty(content, title)` | Keyword-based difficulty detection |
| `estimateReadingTime(content)` | Word count ÷ 200 wpm |

### MDX Components

Components available inside markdown content:

| Component | Usage |
|-----------|-------|
| `<Callout type="note/warning/danger/success/tip">` | Alert boxes with coloured left border |
| `<CodeTabs labels={["npm", "yarn"]}>` | Tabbed code block groups |
| Code blocks (automatic) | Mac-style window header + copy button + Tokyo Night syntax theme |

### UI Components

| Component | Description |
|-----------|-------------|
| `Badge` | Pill-shaped labels (`default`, `outline`, `secondary`, `accent`, `glass`) |
| `Button` | Action buttons (`default`, `outline`, `ghost`, `glass`) |
| `Card` | Hover-animated card with gradient effect |
| `Navbar` | Sticky top navigation with search mockup |

---

## Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| **Content not showing** | Ensure markdown files are in `content/<collection>/` (not inside `recontext/`) |
| **MDX compilation error** | Check for unclosed JSX tags or invalid frontmatter YAML |
| **Styles not applying** | Run `npm run dev` — Tailwind v4 needs the dev server for JIT compilation |
| **`{% raw %}` tags in content** | Run `node scripts/clean_content.js` to strip legacy Jekyll tags |

### Key Commands

```bash
npm run dev    # Start development server (http://localhost:3000)
npm run build  # Production build (verifies types + MDX compilation)
npm run lint   # Check coding standards
```

---

## Contributing

### Code Style

- TypeScript strict mode — all code must pass `tsc --noEmit`
- Components use named exports, not default exports
- Tailwind classes preferred over custom CSS
- File naming: PascalCase for components, camelCase for utilities

### Pull Request Process

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/feature-name`)
3. Make your changes
4. Run `npm run build` to verify
5. Commit with clear messages
6. Push and create a Pull Request

### Project Standards

- No unused imports or dead code
- All components must be typed (no implicit `any`)
- Content changes go in `content/`, code changes go in `recontext/`

---

<p align="center">
  <a href="README.md">← Back to README</a>
</p>
