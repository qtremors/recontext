# ReConText - Tasks

> **Project:** ReConText  
> **Version:** 0.1.0  
> **Last Updated:** 2026-02-12

---

## 📋 To Do

### High Priority
- [ ] Fix `searchParams` in `page.tsx` — needs to be awaited (Next.js 16 async params)
- [ ] Fix hardcoded reading time (`10 min read`) in `[slug]/page.tsx` — use `note.readingTime`
- [ ] Load `Inter` and `JetBrains Mono` fonts — referenced in CSS but never imported in `<head>`

### Medium Priority
- [ ] Remove dead code: `difficultyVariant` variable in `NoteCard.tsx` (computed but unused)
- [ ] Remove dead code: unused `Sidebar.tsx` component (not imported anywhere)
- [ ] Remove unused imports: `Share2`, `Command` in `Navbar.tsx`
- [ ] Add missing `success` variant to `Badge.tsx` (used in `NoteCard.tsx` but not defined)
- [ ] Fix "Categories" nav link — points to `/` (same as home)

### Low Priority
- [ ] Add `clean_content.js` to `package.json` scripts for easier access

---

## 🐛 Bug Fixes

- [ ] **BUG-1:** `searchParams` is not awaited in `page.tsx` (home page)
  - Next.js 16 requires `searchParams` to be awaited, same pattern as `[collection]/page.tsx`
- [ ] **BUG-2:** Reading time displays `10 min read` for all notes
  - `note.readingTime` is computed in `content.ts` but never used in `[slug]/page.tsx`

---

## 💡 Ideas / Future

- Implement actual search functionality (currently just a UI mockup)
- Add share button functionality (copy link / social share)
- Dark/light theme toggle
- Add more content collections (React, TypeScript, Git, etc.)
- Breadcrumb navigation on note pages

---

## 🏗️ Architecture Notes

- Content lives in `content/` (outside the Next.js app) — parsed at build time via `lib/content.ts`
- All metadata (title, date, difficulty, reading time) is auto-inferred but can be overridden with YAML frontmatter
- Design tokens are defined in `globals.css` `@theme` block (Tailwind v4 CSS-first config, no `tailwind.config` file)
- MDX components are registered in `[slug]/page.tsx` via the `components` object

---
