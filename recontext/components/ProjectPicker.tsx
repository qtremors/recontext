"use client";

import { Check, Hash, Inbox } from "lucide-react";
import { useMemo, useState } from "react";
import { INBOX_SLUG, rankSlugs } from "@/lib/capture";
import { cn } from "@/lib/cn";
import type { ProjectOption } from "@/lib/data";

/** Searchable list of the Inbox and projects. `current` is marked; picking calls onPick with a slug. */
export function ProjectPicker({
  projects,
  current,
  onPick,
}: {
  projects: ProjectOption[];
  current: string;
  onPick: (slug: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);

  const options = useMemo(() => {
    const q = query.trim().replace(/^\//, "");
    const inbox = { slug: INBOX_SLUG, name: "Inbox" };
    const sorted = q ? rankSlugs(projects, q, 50) : [...projects].sort((a, b) => a.slug.localeCompare(b.slug));
    return !q || "inbox".includes(q.toLowerCase()) ? [inbox, ...sorted] : sorted;
  }, [projects, query]);

  const active = Math.min(highlight, Math.max(options.length - 1, 0));

  return (
    <div className="flex min-h-0 flex-col">
      <div className="px-4 pt-1 pb-2">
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
              setHighlight((active + step + options.length) % Math.max(options.length, 1));
            }
            if (event.key === "Enter" && options[active]) {
              event.preventDefault();
              onPick(options[active].slug);
            }
          }}
          placeholder="Filter projects"
          aria-label="Filter projects"
          className="h-12 w-full rounded-full bg-raised-2 px-5 text-base md:text-[15px] outline-none placeholder:text-faint focus:ring-2 focus:ring-primary"
        />
      </div>
      <ul role="listbox" aria-label="Projects" className="min-h-0 overflow-y-auto overscroll-contain px-2 pb-4">
        {options.length === 0 && <li className="px-4 py-6 text-center text-sm text-faint">No match</li>}
        {options.map((option, index) => {
          const selected = option.slug === current;
          return (
            <li key={option.slug} role="option" aria-selected={selected}>
              <button
                type="button"
                onClick={() => onPick(option.slug)}
                onMouseMove={() => setHighlight(index)}
                className={cn(
                  "flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 text-left",
                  index === active && "bg-raised-2",
                )}
              >
                <span className="text-faint">
                  {option.slug === INBOX_SLUG ? <Inbox className="size-5" /> : <Hash className="size-5" />}
                </span>
                <span className={cn("flex-1 truncate", option.slug !== INBOX_SLUG && "font-mono text-sm")}>
                  {option.slug === INBOX_SLUG ? "Inbox" : `/${option.slug}`}
                </span>
                {selected && <Check className="size-5 text-primary" />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
