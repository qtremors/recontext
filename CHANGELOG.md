# ReConText Changelog

> **Project:** ReConText  
> **Version:** 0.0.6  
> **Last Updated:** 2026-12-03

---

## [0.0.6] - 2026-12-03

### Added
- **Website**: Project site in `docs/` for GitHub Pages, with live GitHub stats.
- **Privacy Policy**: What ReConText stores and why.

### Changed
- README reorganized: why, use, features, agents, support, credits.
- Examples no longer name other projects.

## [0.0.5] - 2026-12-02

### Added
- **In Progress**: New status between open and done.
- **Kanban Board**: Open, In Progress and Done columns per project, with a switch for Dropped.
- **Global Board**: Every project on one board from the sidebar.
- **Drag And Drop**: Move cards between columns on desktop.
- **Quick Actions**: Start, Mark Done and Reopen on each card.
- **Add From Board**: Type into the Open column; `/project` works there too.
- **List Or Board**: Toggle in each thread's top bar.
- **Expressive Switch**: Used for Show Dropped.
- **`delete_idea`**: MCP tool for deleting when asked.
- **Bottom Navigation**: Inbox, Projects, Board, Search and Settings on phones.
- **Navigation Rail**: On tablets, with the project list beside it from 1024px.
- **Projects Screen**: Filterable project list with descriptions.
- **Column Switcher**: Jump between board columns on phones and tablets.

### Changed
- Threads, counts and agents default to active ideas (open plus in progress).
- Action sheet offers Start, Back To Open and Reopen As In Progress.
- MCP and REST accept `in_progress`, `active` and report active counts.
- Project threads open full screen on phones with a back arrow.
- The bottom bar hides while typing.
- Larger touch targets on board cards.
- License updated to Tremors Source License 2.0.

### Removed
- Slide-out project drawer.
- Old cheat sheets and documentation templates.

## [0.0.4] - 2026-12-02

### Added
- **OLED Design**: Pure black theme with tonal accents, Roboto Flex and spring motion.
- **Adaptive Layout**: Drawer on phones, fixed sidebar from tablets up, safe-area aware.
- **Instant Actions**: New ideas, done, drop, move and edit show before the server answers.
- **Undo**: Done, dropped and moved ideas leave an Undo line in place.
- **Swipe To Done**: Drag an idea sideways on touch screens to mark it done or reopen it.
- **Action Sheet**: Tap an idea on touch screens; hover toolbar and right-click on desktop.
- **Project Switcher**: `Ctrl K` palette; `/` anywhere starts an idea.
- **Destination Picker**: Choose the project from the composer without typing a slash.
- **Day Headings**: Today, Yesterday and dates between ideas.
- **Load Older**: Threads page back past the latest 200 ideas.
- **Jump To Latest**: Button back to the newest idea after scrolling up.
- **Search Highlights**: Matching words are marked in results.
- **Install And Share**: Installable app with Share to ReConText on Android.
- **Logo**: New vector logo and icons.
- **Loading And Error Screens**: Page-shaped placeholders while loading, retry on failure.
- **Expressive Loader**: Shape-morphing loading indicator.
- **Collapsing Title**: Settings title folds into the top bar on scroll.
- **Haptics**: Light vibration on send, done, undo and delete where supported.

### Changed
- Pages load with fewer database round trips.
- Repo sync runs after the page shows and refreshes the sidebar itself.
- Settings uses grouped rows, in-app confirmations and snippet tabs.

### Fixed
- Changes no longer need a manual refresh to show.
- Copy works when the app is opened over plain HTTP.
- A resent idea no longer fails after a dropped connection.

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
