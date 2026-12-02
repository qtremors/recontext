"use client";

import { ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { LoadingIndicator } from "@/components/LoadingIndicator";
import { useShell, type NavProject } from "@/components/shellContext";
import { cn } from "@/lib/cn";

/**
 * Filterable project list. "pane" is the compact list beside the content on large screens;
 * "page" is the Projects screen on phones and tablets, with larger rows and descriptions.
 */
export function ProjectList({ projects, variant }: { projects: NavProject[]; variant: "pane" | "page" }) {
  const pathname = usePathname();
  const { syncing } = useShell();
  const [filter, setFilter] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const page = variant === "page";

  const { active, rest, hiddenCount } = useMemo(() => {
    const q = filter.trim().replace(/^\//, "").toLowerCase();
    const visible = projects.filter(
      (p) => (showHidden || !p.hidden || (q && p.hasIdeas)) && (!q || p.slug.includes(q) || p.name.toLowerCase().includes(q)),
    );
    return {
      // Projects with ideas keep their most-recent-first order; the rest are alphabetical.
      active: visible.filter((p) => p.hasIdeas),
      rest: visible.filter((p) => !p.hasIdeas).sort((a, b) => a.slug.localeCompare(b.slug)),
      hiddenCount: projects.filter((p) => p.hidden).length,
    };
  }, [projects, filter, showHidden]);

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", page && "mx-auto w-full max-w-2xl")}>
      <div className={cn("shrink-0 pb-2", page ? "px-4 sm:px-6" : "px-3")}>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filter projects"
            aria-label="Filter projects"
            enterKeyHint="search"
            className={cn(
              "w-full rounded-full bg-row pr-4 pl-11 text-base outline-none placeholder:text-faint focus:ring-2 focus:ring-primary md:text-[15px]",
              page ? "h-12" : "h-11",
            )}
          />
        </div>
      </div>

      <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4", page ? "px-4 sm:px-6" : "px-3")}>
        {projects.length === 0 && (
          <p className="flex items-center gap-2 px-4 py-6 text-sm text-faint">
            {syncing ? (
              <>
                <LoadingIndicator size={18} label="Fetching repos" className="text-primary" /> Fetching your repos
              </>
            ) : (
              "No projects yet. Sync repos or add one in Settings."
            )}
          </p>
        )}
        {projects.length > 0 && active.length + rest.length === 0 && (
          <p className="px-4 py-6 text-sm text-faint">No project matches &ldquo;{filter}&rdquo;.</p>
        )}

        {active.length > 0 && <SectionLabel>With Ideas</SectionLabel>}
        <Rows projects={active} pathname={pathname} page={page} />

        {rest.length > 0 && (
          <SectionLabel>
            {active.length > 0 ? "Other Projects" : "Projects"}
            {syncing && <LoadingIndicator size={14} label="Syncing repos" />}
          </SectionLabel>
        )}
        <Rows projects={rest} pathname={pathname} page={page} />

        {hiddenCount > 0 && !filter && (
          <button
            type="button"
            onClick={() => setShowHidden((value) => !value)}
            className="mt-3 min-h-11 rounded-full px-4 text-left text-sm text-faint hover:bg-row hover:text-muted"
          >
            {showHidden ? "Hide archived repos" : `Show ${hiddenCount} archived or missing`}
          </button>
        )}
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-2 px-4 pt-5 pb-2 text-sm font-medium text-primary">{children}</div>;
}

function Rows({ projects, pathname, page }: { projects: NavProject[]; pathname: string; page: boolean }) {
  if (projects.length === 0) return null;
  if (!page) {
    return projects.map((project) => {
      const active = pathname === `/p/${project.slug}`;
      return (
        <Link
          key={project.id}
          href={`/p/${project.slug}`}
          aria-current={active ? "page" : undefined}
          className={cn(
            "press flex min-h-11 items-center gap-2 rounded-full px-4 text-[15px] transition-colors",
            active ? "bg-secondary-container font-medium text-on-secondary-container" : "hover:bg-row",
            project.hidden && !active && "opacity-55",
          )}
        >
          <span className={cn("font-mono text-[13px]", active ? "opacity-70" : "text-faint")}>/</span>
          <span className="min-w-0 flex-1 truncate">{project.slug}</span>
          <Count value={project.activeCount} active={active} />
        </Link>
      );
    });
  }
  // Phone and tablet screen: connected rows with room for a thumb and a description line.
  return (
    <div className="group-connected">
      {projects.map((project) => (
        <Link
          key={project.id}
          href={`/p/${project.slug}`}
          className={cn("flex min-h-[68px] items-center gap-3 px-5 py-3 active:bg-raised", project.hidden && "opacity-55")}
        >
          <div className="min-w-0 flex-1">
            <div className="truncate font-mono text-[15px]">/{project.slug}</div>
            {project.description && <div className="truncate text-sm text-faint">{project.description}</div>}
          </div>
          <Count value={project.activeCount} active={false} />
          <ChevronRight className="size-5 shrink-0 text-faint" />
        </Link>
      ))}
    </div>
  );
}

function Count({ value, active }: { value: number; active: boolean }) {
  if (value <= 0) return null;
  return (
    <span
      className={cn(
        "min-w-6 shrink-0 rounded-full px-2 py-0.5 text-center text-xs font-medium tabular-nums",
        active ? "bg-on-secondary-container text-secondary-container" : "bg-primary-container text-on-primary-container",
      )}
    >
      {value}
    </span>
  );
}
