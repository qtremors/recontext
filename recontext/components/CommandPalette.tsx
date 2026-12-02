"use client";

import { CornerDownLeft, Hash, Inbox, Search, Settings, SquareKanban } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { NavProject } from "@/components/shellContext";
import { Sheet } from "@/components/ui";
import { rankSlugs } from "@/lib/capture";
import { cn } from "@/lib/cn";

type Entry = { key: string; label: string; detail?: string; href: string; icon: React.ReactNode };

const STATIC: Entry[] = [
  { key: "inbox", label: "Inbox", href: "/inbox", icon: <Inbox className="size-5" /> },
  { key: "board", label: "Board", href: "/board", icon: <SquareKanban className="size-5" /> },
  { key: "search", label: "Search Ideas", href: "/search", icon: <Search className="size-5" /> },
  { key: "settings", label: "Settings", href: "/settings", icon: <Settings className="size-5" /> },
];

/** Ctrl/Cmd+K switcher: type to jump to a project or a page. */
export function CommandPalette({
  open,
  onClose,
  projects,
  inboxActive,
}: {
  open: boolean;
  onClose: () => void;
  projects: NavProject[];
  inboxActive: number;
}) {
  return (
    <Sheet open={open} onClose={onClose} label="Jump to a project" width="md" placement="top">
      {/* Remounted on every open, so the query and highlight start fresh. */}
      {open && <PaletteBody onClose={onClose} projects={projects} inboxActive={inboxActive} />}
    </Sheet>
  );
}

function PaletteBody({ onClose, projects, inboxActive }: { onClose: () => void; projects: NavProject[]; inboxActive: number }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);

  const entries = useMemo(() => {
    const q = query.trim().replace(/^\//, "").toLowerCase();
    const pages = STATIC.filter((entry) => !q || entry.label.toLowerCase().includes(q)).map((entry) =>
      entry.key === "inbox" && inboxActive > 0 ? { ...entry, detail: `${inboxActive} active` } : entry,
    );
    const ranked = rankSlugs(
      projects.filter((p) => !p.hidden || p.hasIdeas),
      q,
      q ? 12 : 8,
    ).map<Entry>((p) => ({
      key: p.id,
      label: `/${p.slug}`,
      detail: p.activeCount > 0 ? `${p.activeCount} active` : undefined,
      href: `/p/${p.slug}`,
      icon: <Hash className="size-5" />,
    }));
    return [...pages, ...ranked];
  }, [projects, query, inboxActive]);

  const active = Math.min(highlight, Math.max(entries.length - 1, 0));

  function go(entry: Entry | undefined) {
    if (!entry) return;
    onClose();
    router.push(entry.href);
  }

  return (
    <div className="flex min-h-0 flex-col">
      <div className="px-4 pt-3 pb-2 md:pt-4">
        <input
          autoFocus
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setHighlight(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              setHighlight((active + step + entries.length) % Math.max(entries.length, 1));
            }
            if (event.key === "Enter") {
              event.preventDefault();
              go(entries[active]);
            }
          }}
          placeholder="Jump to a project or page"
          aria-label="Jump to a project or page"
          className="h-12 w-full rounded-full bg-raised-2 px-5 text-base md:text-[15px] outline-none placeholder:text-faint focus:ring-2 focus:ring-primary"
        />
      </div>
      <ul role="listbox" aria-label="Results" className="min-h-0 overflow-y-auto overscroll-contain px-2 pb-3">
        {entries.length === 0 && <li className="px-4 py-6 text-center text-sm text-faint">No match</li>}
        {entries.map((entry, index) => (
          <li key={entry.key} role="option" aria-selected={index === active}>
            <button
              type="button"
              onClick={() => go(entry)}
              onMouseMove={() => setHighlight(index)}
              className={cn(
                "flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 text-left",
                index === active ? "bg-secondary-container text-on-secondary-container" : "text-text",
              )}
            >
              <span className={index === active ? "" : "text-faint"}>{entry.icon}</span>
              <span className={cn("flex-1 truncate", entry.label.startsWith("/") && "font-mono text-sm")}>{entry.label}</span>
              {entry.detail && <span className="text-xs opacity-70">{entry.detail}</span>}
              {index === active && <CornerDownLeft className="hidden size-4 opacity-70 md:block" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
