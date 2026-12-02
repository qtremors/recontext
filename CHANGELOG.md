# ReConText Changelog

> **Project:** ReConText  
> **Version:** 0.0.3  
> **Last Updated:** 2026-12-02

---

## [0.0.3] - 2026-12-02

### Added
- **Chat Capture**: `/project idea` saves to that project; plain text goes to the current thread or Inbox.
- **Slash Completion**: Fuzzy project list while typing `/`.
- **GitHub Sign-In**: Allow-listed logins only.
- **Repo Projects**: GitHub repos sync as projects, on first visit and every 6 hours.
- **Idea Actions**: Done, drop, reopen, edit, move, copy and delete.
- **Status Tabs**: Open, Done, Dropped and All per thread.
- **Search**: Across every project.
- **Other Projects**: Manual projects for ideas without a repo.
- **API Tokens**: Create and revoke in Settings.
- **MCP Server**: `list_projects`, `get_ideas`, `search_ideas`, `add_idea` and `update_idea` at `/api/mcp`.
- **REST API**: Projects and ideas under `/api/v1`.

### Changed
- Rebuilt as an idea-capture app on Neon Postgres.
- New light and dark theme that follows the system.

### Removed
- Cheat-sheet site, MDX rendering and its components.

## [0.0.1] - 2026-01-23

### Added
- **Top Navbar**: Sticky navigation with search mockup and responsive menu.
- **Table of Contents**: Sticky left-sidebar TOC with scroll-aware active highlighting.
- **MDX Components**: `CodeTabs` for grouped code blocks, `Callout` for styled alert boxes, `Pre` for enhanced code blocks with copy button.
- **Design System**: "Cosmic Night" theme with `Card`, `Badge`, and `Button` components.
- **Smart Content**: Auto-inferred metadata (title, date, difficulty, reading time) from markdown files.
- **Content Filtering**: Category filter tabs on home page.

### Changed
- Migrated from Jekyll/Legacy HTML to Next.js 14 App Router.
- Restructured content directory to `/content`.
- Updated all markdown files to support MDX.

### Removed
- Legacy `assets` folder.
- `_config.yml` and other Jekyll configuration files.
