# ReConText Changelog

> **Project:** ReConText  
> **Version:** 0.1.0  
> **Last Updated:** 2026-02-12

---

## [0.1.0] - 2026-01-23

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
