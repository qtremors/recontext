"use client";

import { Inbox, Menu, Search, Settings, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";

export type NavProject = {
  id: string;
  slug: string;
  name: string;
  openCount: number;
  hidden: boolean;
  hasIdeas: boolean;
};

type ShellProps = {
  user: { name: string; login: string | null; image: string | null };
  inboxOpen: number;
  projects: NavProject[];
  firstSync: boolean;
  children: React.ReactNode;
};

export function Shell({ user, inboxOpen, projects, firstSync, children }: ShellProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex h-dvh overflow-hidden">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-border bg-surface transition-transform md:static md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        // Close the drawer when any link inside it is followed.
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) setOpen(false);
        }}
      >
        <div className="flex items-center gap-2 px-4 pt-4 pb-2">
          <Image src="/recontext.png" alt="" width={28} height={28} />
          <span className="text-lg font-semibold tracking-tight">ReConText</span>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="ml-auto rounded-full p-2 text-muted hover:bg-surface-2 md:hidden"
          >
            <X className="size-5" />
          </button>
        </div>
        <SidebarNav inboxOpen={inboxOpen} projects={projects} firstSync={firstSync} />
        <div className="flex items-center gap-2 border-t border-border p-3">
          {user.image ? (
            <Image src={user.image} alt="" width={28} height={28} className="rounded-full" unoptimized />
          ) : (
            <div className="size-7 rounded-full bg-surface-2" />
          )}
          <span className="min-w-0 flex-1 truncate text-sm">{user.login ?? user.name}</span>
          <NavIcon href="/search" label="Search">
            <Search className="size-5" />
          </NavIcon>
          <NavIcon href="/settings" label="Settings">
            <Settings className="size-5" />
          </NavIcon>
        </div>
      </aside>

      {open && (
        <div aria-hidden className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setOpen(false)} />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setOpen(true)}
          className="fixed top-3 left-3 z-20 rounded-full border border-border bg-surface p-2 text-muted shadow-sm md:hidden"
        >
          <Menu className="size-5" />
        </button>
        {children}
      </div>
    </div>
  );
}

function NavIcon({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href;
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className={cn("rounded-full p-2 hover:bg-surface-2", active ? "bg-accent-soft text-accent" : "text-muted")}
    >
      {children}
    </Link>
  );
}

function SidebarNav({ inboxOpen, projects, firstSync }: { inboxOpen: number; projects: NavProject[]; firstSync: boolean }) {
  const pathname = usePathname();
  const [filter, setFilter] = useState("");
  const [showHidden, setShowHidden] = useState(false);

  const { active, rest, hiddenCount } = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const matches = projects.filter(
      (p) => (showHidden || !p.hidden) && (!q || p.slug.includes(q) || p.name.toLowerCase().includes(q)),
    );
    return {
      // Projects with ideas keep their most-recent-first order; the rest are alphabetical.
      active: matches.filter((p) => p.hasIdeas),
      rest: matches.filter((p) => !p.hasIdeas).sort((a, b) => a.slug.localeCompare(b.slug)),
      hiddenCount: projects.filter((p) => p.hidden).length,
    };
  }, [projects, filter, showHidden]);

  return (
    <nav className="flex min-h-0 flex-1 flex-col">
      <div className="px-3 pb-2">
        <NavRow href="/inbox" active={pathname === "/inbox"} count={inboxOpen}>
          <Inbox className="size-4 shrink-0" />
          <span>Inbox</span>
        </NavRow>
      </div>
      <div className="px-3 pb-2">
        <input
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filter projects"
          aria-label="Filter projects"
          className="w-full rounded-full border border-border bg-bg px-4 py-2 text-sm outline-none placeholder:text-muted focus:border-accent"
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {projects.length === 0 && (
          <p className="px-3 py-2 text-sm text-muted">
            {firstSync ? "Fetching your repos. Reload in a moment." : "No projects. Sync repos or add one in Settings."}
          </p>
        )}
        {active.length > 0 && <SectionLabel>With Ideas</SectionLabel>}
        {active.map((p) => (
          <ProjectRow key={p.id} project={p} active={pathname === `/p/${p.slug}`} />
        ))}
        {rest.length > 0 && <SectionLabel>Projects</SectionLabel>}
        {rest.map((p) => (
          <ProjectRow key={p.id} project={p} active={pathname === `/p/${p.slug}`} />
        ))}
        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setShowHidden((value) => !value)}
            className="mt-2 w-full rounded-lg px-3 py-1.5 text-left text-xs text-muted hover:bg-surface-2"
          >
            {showHidden ? "Hide archived repos" : `Show ${hiddenCount} archived or missing`}
          </button>
        )}
      </div>
    </nav>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="px-3 pt-3 pb-1 text-xs font-medium tracking-wide text-muted uppercase">{children}</div>;
}

function ProjectRow({ project, active }: { project: NavProject; active: boolean }) {
  return (
    <NavRow href={`/p/${project.slug}`} active={active} count={project.openCount} muted={project.hidden}>
      <span className="text-muted">/</span>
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
        "flex items-center gap-2 rounded-full px-3 py-2 text-sm transition-colors",
        active ? "bg-accent-soft font-medium text-accent" : "hover:bg-surface-2",
        muted && !active && "opacity-60",
      )}
    >
      <span className="flex min-w-0 flex-1 items-center gap-1">{children}</span>
      {count > 0 && (
        <span className={cn("rounded-full px-2 text-xs tabular-nums", active ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted")}>
          {count}
        </span>
      )}
    </Link>
  );
}
