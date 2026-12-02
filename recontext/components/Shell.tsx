"use client";

import { Command, Inbox, Menu, Search, Settings, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { autoSyncAction } from "@/app/actions";
import { CommandPalette } from "@/components/CommandPalette";
import { LoadingIndicator } from "@/components/LoadingIndicator";
import { Logo } from "@/components/Logo";
import { IconButton } from "@/components/ui";
import { cn } from "@/lib/cn";

export type NavProject = {
  id: string;
  slug: string;
  name: string;
  openCount: number;
  hidden: boolean;
  hasIdeas: boolean;
};

type ShellContextValue = { openDrawer: () => void; openPalette: () => void };
const ShellContext = createContext<ShellContextValue>({ openDrawer: () => {}, openPalette: () => {} });

export const useShell = () => useContext(ShellContext);

type ShellProps = {
  user: { name: string; login: string | null; image: string | null };
  inboxOpen: number;
  projects: NavProject[];
  /** The session's copy says repos are stale; the server re-checks before syncing. */
  syncStale: boolean;
  children: React.ReactNode;
};

const WIDE = "(min-width: 768px)";
const subscribeWide = (notify: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

/** True where the sidebar is always on screen. Assumed true on the server. */
function useWide(): boolean {
  return useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => true);
}

export function Shell({ user, inboxOpen, projects, syncStale, children }: ShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const wide = useWide();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const syncing = useAutoSync(syncStale);
  const context = useMemo(
    () => ({ openDrawer: () => setDrawerOpen(true), openPalette: () => setPaletteOpen(true) }),
    [],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
      if (event.key === "Escape") setDrawerOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <ShellContext.Provider value={context}>
      <div className="flex h-dvh overflow-hidden bg-bg">
        <aside
          aria-label="Projects"
          // Off screen on phones while closed: keep its links out of the Tab order.
          inert={!wide && !drawerOpen}
          className={cn(
            "fixed inset-y-0 left-0 z-40 flex w-[min(20rem,86vw)] flex-col bg-bg pt-[env(safe-area-inset-top)] transition-transform duration-[var(--spring-duration)] ease-[var(--spring)]",
            "md:static md:z-auto md:w-72 md:translate-x-0 md:border-r md:border-row lg:w-80",
            drawerOpen ? "translate-x-0 shadow-2xl shadow-black" : "-translate-x-full",
          )}
          // Close the drawer when any link inside it is followed.
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) setDrawerOpen(false);
          }}
        >
          <div className="flex h-16 shrink-0 items-center gap-2.5 px-5">
            <Logo size={30} />
            <span className="text-lg font-semibold tracking-tight">ReConText</span>
            <IconButton label="Close menu" size="sm" onClick={() => setDrawerOpen(false)} className="ml-auto md:hidden">
              <X className="size-5" />
            </IconButton>
          </div>

          <div className="px-3 pb-3">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="press flex h-11 w-full items-center gap-3 rounded-full bg-row px-4 text-left text-sm text-faint transition-colors hover:bg-raised"
            >
              <Search className="size-4" />
              <span className="flex-1">Jump to project</span>
              <kbd className="hidden items-center gap-0.5 rounded-md bg-raised-2 px-1.5 py-0.5 font-sans text-xs text-muted md:flex">
                <Command className="size-3" />K
              </kbd>
            </button>
          </div>

          <SidebarNav inboxOpen={inboxOpen} projects={projects} syncing={syncing} />

          <div className="flex shrink-0 items-center gap-1 border-t border-row px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            <Link
              href="/settings"
              className="press flex min-w-0 flex-1 items-center gap-3 rounded-full py-1.5 pr-3 pl-1.5 hover:bg-row"
            >
              {user.image ? (
                <Image src={user.image} alt="" width={32} height={32} className="rounded-full" unoptimized />
              ) : (
                <span className="size-8 rounded-full bg-raised-2" />
              )}
              <span className="truncate text-sm">{user.login ?? user.name}</span>
            </Link>
            <NavIcon href="/search" label="Search">
              <Search className="size-5" />
            </NavIcon>
            <NavIcon href="/settings" label="Settings">
              <Settings className="size-5" />
            </NavIcon>
          </div>
        </aside>

        <div
          aria-hidden
          onClick={() => setDrawerOpen(false)}
          className={cn(
            "fixed inset-0 z-30 bg-black/70 backdrop-blur-[2px] transition-opacity md:hidden",
            drawerOpen ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        />

        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} projects={projects} inboxOpen={inboxOpen} />
    </ShellContext.Provider>
  );
}

/** Starts one background repo sync per page load when stale, and refreshes when it changed anything. */
function useAutoSync(stale: boolean): boolean {
  const router = useRouter();
  const started = useRef(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!stale || started.current) return;
    started.current = true;
    autoSyncAction()
      .then((result) => {
        if (result.ok && result.data) router.refresh();
      })
      .finally(() => setDone(true));
  }, [stale, router]);

  return stale && !done;
}

/** The menu button screens put in their top bar; hidden where the sidebar is always visible. */
export function MenuButton() {
  const { openDrawer } = useShell();
  return (
    <IconButton label="Open menu" onClick={openDrawer} className="-ml-2 md:hidden">
      <Menu className="size-6" />
    </IconButton>
  );
}

function NavIcon({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  const active = usePathname() === href;
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className={cn(
        "press flex size-10 items-center justify-center rounded-full",
        active ? "bg-secondary-container text-on-secondary-container" : "text-muted hover:bg-row hover:text-text",
      )}
    >
      {children}
    </Link>
  );
}

function SidebarNav({ inboxOpen, projects, syncing }: { inboxOpen: number; projects: NavProject[]; syncing: boolean }) {
  const pathname = usePathname();
  const [showHidden, setShowHidden] = useState(false);

  const { active, rest, hiddenCount } = useMemo(() => {
    const visible = projects.filter((p) => showHidden || !p.hidden);
    return {
      // Projects with ideas keep their most-recent-first order; the rest are alphabetical.
      active: visible.filter((p) => p.hasIdeas),
      rest: visible.filter((p) => !p.hasIdeas).sort((a, b) => a.slug.localeCompare(b.slug)),
      hiddenCount: projects.filter((p) => p.hidden).length,
    };
  }, [projects, showHidden]);

  return (
    <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-3 pb-3">
      <NavRow href="/inbox" active={pathname === "/inbox"} count={inboxOpen}>
        <Inbox className="size-[18px] shrink-0" />
        <span>Inbox</span>
      </NavRow>

      {projects.length === 0 && (
        <p className="flex items-center gap-2 px-4 py-3 text-sm text-faint">
          {syncing ? (
            <>
              <LoadingIndicator size={18} label="Fetching repos" className="text-primary" /> Fetching your repos
            </>
          ) : (
            "No projects yet. Sync repos or add one in Settings."
          )}
        </p>
      )}

      {active.length > 0 && <SectionLabel>With Ideas</SectionLabel>}
      {active.map((p) => (
        <ProjectRow key={p.id} project={p} active={pathname === `/p/${p.slug}`} />
      ))}

      {rest.length > 0 && (
        <SectionLabel>
          Projects
          {syncing && <LoadingIndicator size={14} label="Syncing repos" />}
        </SectionLabel>
      )}
      {rest.map((p) => (
        <ProjectRow key={p.id} project={p} active={pathname === `/p/${p.slug}`} />
      ))}

      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setShowHidden((value) => !value)}
          className="mt-2 rounded-full px-4 py-2 text-left text-xs text-faint hover:bg-row hover:text-muted"
        >
          {showHidden ? "Hide archived repos" : `Show ${hiddenCount} archived or missing`}
        </button>
      )}
    </nav>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-2 px-4 pt-5 pb-1.5 text-xs font-medium tracking-wide text-primary">{children}</div>;
}

function ProjectRow({ project, active }: { project: NavProject; active: boolean }) {
  return (
    <NavRow href={`/p/${project.slug}`} active={active} count={project.openCount} muted={project.hidden}>
      <span className={cn("font-mono text-[13px]", active ? "opacity-70" : "text-faint")}>/</span>
      <span className="truncate">{project.slug}</span>
    </NavRow>
  );
}

function NavRow({
  href,
  active,
  count,
  muted,
  children,
}: {
  href: string;
  active: boolean;
  count: number;
  muted?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "press flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] transition-colors",
        active ? "bg-secondary-container font-medium text-on-secondary-container" : "text-text hover:bg-row",
        muted && !active && "opacity-55",
      )}
    >
      <span className="flex min-w-0 flex-1 items-center gap-2.5">{children}</span>
      {count > 0 && (
        <span
          className={cn(
            "min-w-6 rounded-full px-2 py-0.5 text-center text-xs font-medium tabular-nums",
            active ? "bg-on-secondary-container text-secondary-container" : "bg-primary-container text-on-primary-container",
          )}
        >
          {count}
        </span>
      )}
    </Link>
  );
}
