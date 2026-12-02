"use client";

import { FolderGit2, Inbox, Search, Settings, SquareKanban, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { autoSyncAction } from "@/app/actions";
import { CommandPalette } from "@/components/CommandPalette";
import { Logo } from "@/components/Logo";
import { ProjectList } from "@/components/ProjectList";
import { ShellContext, type NavProject } from "@/components/shellContext";
import { cn } from "@/lib/cn";

export { useShell, type NavProject } from "@/components/shellContext";

type ShellProps = {
  user: { name: string; login: string | null; image: string | null };
  inboxActive: number;
  projects: NavProject[];
  /** The session's copy says repos are stale; the server re-checks before syncing. */
  syncStale: boolean;
  children: React.ReactNode;
};

type Destination = { href: string; label: string; icon: LucideIcon; match: (path: string) => boolean };

const DESTINATIONS: Destination[] = [
  { href: "/inbox", label: "Inbox", icon: Inbox, match: (path) => path === "/inbox" || path === "/share" },
  { href: "/projects", label: "Projects", icon: FolderGit2, match: (path) => path === "/projects" || path.startsWith("/p/") },
  { href: "/board", label: "Board", icon: SquareKanban, match: (path) => path === "/board" },
  { href: "/search", label: "Search", icon: Search, match: (path) => path === "/search" },
  { href: "/settings", label: "Settings", icon: Settings, match: (path) => path === "/settings" },
];

/**
 * Adaptive navigation (M3): a bottom navigation bar on phones, a navigation rail from tablet
 * width, and the rail plus a project list pane from 1024px.
 */
export function Shell({ user, inboxActive, projects, syncStale, children }: ShellProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const syncing = useAutoSync(syncStale);
  const pathname = usePathname();
  const context = useMemo(() => ({ openPalette: () => setPaletteOpen(true), syncing }), [syncing]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Detail screens (a project thread, the share form) take the whole phone screen, like a chat.
  const detail = pathname.startsWith("/p/") || pathname === "/share";
  const badges: Record<string, number> = { "/inbox": inboxActive };

  return (
    <ShellContext.Provider value={context}>
      <div className="flex h-dvh flex-col overflow-hidden bg-bg md:flex-row">
        <nav
          aria-label="Main"
          className="hidden w-20 shrink-0 flex-col items-center gap-1 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] md:flex"
        >
          <Link href="/inbox" aria-label="ReConText" className="press mb-4 rounded-2xl p-2">
            <Logo size={36} />
          </Link>
          {DESTINATIONS.map((destination) => (
            <NavItem key={destination.href} destination={destination} active={destination.match(pathname)} badge={badges[destination.href]} />
          ))}
          <Link href="/settings" aria-label={`Signed in as ${user.login ?? user.name}`} className="press mt-auto rounded-full">
            {user.image ? (
              <Image src={user.image} alt="" width={36} height={36} className="rounded-full" unoptimized />
            ) : (
              <span className="block size-9 rounded-full bg-raised-2" />
            )}
          </Link>
        </nav>

        <aside aria-label="Projects" className="hidden w-80 shrink-0 flex-col border-r border-row lg:flex">
          <div className="flex h-16 shrink-0 items-center px-5 pt-[env(safe-area-inset-top)]">
            <span className="text-lg font-semibold tracking-tight">Projects</span>
          </div>
          <ProjectList projects={projects} variant="pane" />
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</main>

        <nav
          aria-label="Main"
          className={cn(
            "hide-when-typing grid shrink-0 grid-cols-5 border-t border-row bg-bg pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden",
            detail && "hidden",
          )}
        >
          {DESTINATIONS.map((destination) => (
            <NavItem key={destination.href} destination={destination} active={destination.match(pathname)} badge={badges[destination.href]} />
          ))}
        </nav>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} projects={projects} inboxActive={inboxActive} />
    </ShellContext.Provider>
  );
}

/** M3 navigation item: icon in a pill indicator, label underneath. Used by the bar and the rail. */
function NavItem({ destination, active, badge }: { destination: Destination; active: boolean; badge?: number }) {
  const Icon = destination.icon;
  return (
    <Link
      href={destination.href}
      aria-current={active ? "page" : undefined}
      className="group flex min-h-14 flex-col items-center justify-center gap-1 px-1 md:w-full md:py-1.5"
    >
      <span className="relative flex h-8 w-14 items-center justify-center">
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 rounded-full transition-[transform,opacity,background-color] duration-[var(--spring-duration)] ease-[var(--spring)]",
            active ? "scale-x-100 bg-secondary-container opacity-100" : "scale-x-50 opacity-0 group-hover:scale-x-100 group-hover:bg-row group-hover:opacity-100",
          )}
        />
        <Icon
          className={cn("relative size-6 transition-colors", active ? "text-on-secondary-container" : "text-muted group-hover:text-text")}
          strokeWidth={active ? 2.25 : 1.75}
        />
        {badge ? (
          <span className="absolute -top-1 right-1.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 font-semibold text-on-primary tabular-nums">
            {badge > 99 ? "99+" : badge}
          </span>
        ) : null}
      </span>
      <span className={cn("text-xs transition-colors", active ? "font-semibold text-text" : "font-medium text-muted")}>{destination.label}</span>
    </Link>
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
