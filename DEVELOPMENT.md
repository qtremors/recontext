# ReConText - Developer Documentation

> Comprehensive documentation for developers working on ReConText.

**Version:** 0.2.0 | **Last Updated:** 2026-01-23

---

## Table of Contents

- [Maintenance](#maintenance)
- [Content Creation](#content-creation)
- [Component Guide](#component-guide)
- [Project Structure](#project-structure)

---

## Maintenance

### Quick Start
All application code resides in the `recontext/` directory.

```bash
cd recontext
npm install
npm run dev
```

Visit `http://localhost:3000`.

### Key Commands
- `npm run dev` - Start development server.
- `npm run build` - Production build (verifies types + MDX compilation).
- `npm run lint` - Check for coding standards.

---

## Content Creation

Content is located in the `content/` root directory.

### "Smart Content" Workflow
You can simply drop Markdown files into any collection folder.

**Example:**
File: `content/python/fast-api-guide.md`
- **Url:** `/python/fast-api-guide`
- **Title:** "Fast Api Guide" (Auto-generated)
- **Date:** Creation date of the file (Auto-generated)
- **Difficulty:** Inferred from content (Beginner/Intermediate/Advanced)

### Overriding Metadata (Frontmatter)
If you need specific control, use YAML frontmatter at the top of the file:

```markdown
---
title: "The Ultimate FastAPI Guide"
date: "2024-01-01"
excerpt: "A custom summary for the card view."
difficulty: "Advanced"
---
```

---

## Component Guide

The project uses a **"Cosmic Night"** theme with glassmorphism. Use these components to match the aesthetic.

### Callouts
Use the `<Callout>` component for highlighted blocks.

```tsx
<Callout type="note" title="Note">
  Standard information.
</Callout>

<Callout type="warning">
  Yellow warning box.
</Callout>
```

### Code Blocks
Standard markdown code blocks are automatically enhanced with **Tokyo Night** syntax highlighting and a "Mac-style" window header.

### Code Tabs
Group related code snippets together.

```tsx
<CodeTabs labels={["npm", "yarn"]}>
  {/* Code blocks here */}
</CodeTabs>
```

---

## Project Structure

```
research/
├── content/                  # Raw markdown files
│   ├── python/               # Topic collection
│   │   ├── intro.md          # Content file
│   │   └── ...
│   └── ...
├── recontext/                # Web Application
│   ├── app/                  # Next.js App Router
│   ├── components/           # Shared Components
│   │   ├── ui/               # Generic UI (Button, Badge)
│   │   └── mdx/              # MDX specific (Pre, Callout)
│   ├── lib/                  # Utilities (content parsing)
│   └── public/               # Static assets
├── README.md                 # User-facing documentation
├── DEVELOPMENT.md            # This file
├── CHANGELOG.md              # Version history
└── LICENSE.md                # License terms
```

---

<p align="center">
  <a href="README.md">← Back to README</a>
</p>
