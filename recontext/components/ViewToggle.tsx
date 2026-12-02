import { LayoutList, SquareKanban } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export type ThreadView = "list" | "board";

export function parseView(value: unknown): ThreadView {
  return value === "board" ? "board" : "list";
}

/** Connected icon toggle between the chat list and the kanban board. */
export function ViewToggle({ view, listHref, boardHref }: { view: ThreadView; listHref: string; boardHref: string }) {
  const options = [
    { value: "list" as const, href: listHref, label: "List view", icon: <LayoutList className="size-[18px]" /> },
    { value: "board" as const, href: boardHref, label: "Board view", icon: <SquareKanban className="size-[18px]" /> },
  ];
  return (
    <nav aria-label="View" className="flex gap-0.5">
      {options.map((option, index) => {
        const active = option.value === view;
        return (
          <Link
            key={option.value}
            href={option.href}
            replace
            scroll={false}
            aria-label={option.label}
            aria-current={active ? "page" : undefined}
            title={option.label}
            className={cn(
              "press flex h-9 w-11 items-center justify-center transition-colors",
              index === 0 ? "rounded-l-full rounded-r-md" : "rounded-l-md rounded-r-full",
              active ? "bg-secondary-container text-on-secondary-container" : "bg-row text-muted hover:bg-raised hover:text-text",
            )}
          >
            {option.icon}
          </Link>
        );
      })}
    </nav>
  );
}
