"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useShell } from "@/components/shellContext";
import { cn } from "@/lib/cn";

type TopBarProps = {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badges?: React.ReactNode;
  actions?: React.ReactNode;
  below?: React.ReactNode;
  /**
   * Large flexible bar: a big title under the bar that collapses into the bar as the page
   * scrolls. Use on pages that scroll as a whole (the bar must sit inside the scroll area).
   */
  large?: boolean;
  /** Makes the title a button that opens the project switcher. */
  titleOpensPalette?: boolean;
  /** Back destination, shown below 1024px where the project pane is hidden. */
  back?: string;
};

/** Screen top bar: menu button on phones, a title block, trailing actions, and an optional row under it. */
export function TopBar({ title, subtitle, badges, actions, below, large = false, titleOpensPalette = false, back }: TopBarProps) {
  const { openPalette } = useShell();
  const bigTitle = useRef<HTMLDivElement>(null);
  const [collapsed, setCollapsed] = useState(!large);

  useEffect(() => {
    const element = bigTitle.current;
    if (!large || !element) return;
    // The title counts as gone once it slides under the 64px bar.
    const observer = new IntersectionObserver(([entry]) => setCollapsed(!entry.isIntersecting), {
      rootMargin: "-64px 0px 0px 0px",
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [large]);

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-20 shrink-0 pt-[env(safe-area-inset-top)] backdrop-blur-xl transition-colors duration-300",
          large && collapsed ? "bg-row/90" : "bg-bg/85",
        )}
      >
        <div className="mx-auto flex min-h-16 w-full max-w-4xl items-center gap-2 px-4 sm:px-6">
          {back && (
            <Link
              href={back}
              aria-label="Back"
              title="Back"
              className="press -ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-text hover:bg-raised lg:hidden"
            >
              <ArrowLeft className="size-6" />
            </Link>
          )}
          <div
            className={cn(
              "min-w-0 flex-1 py-2 transition-[opacity,translate] duration-300",
              large && !collapsed && "pointer-events-none translate-y-1 opacity-0",
            )}
            aria-hidden={large && !collapsed}
          >
            <div className="flex min-w-0 items-center gap-2">
              <h1 className="flex min-w-0 text-xl font-semibold tracking-tight">
                {titleOpensPalette ? (
                  <button
                    type="button"
                    onClick={openPalette}
                    title="Switch project"
                    className="press -ml-2 flex max-w-[calc(100%+0.5rem)] min-w-0 items-center gap-1 rounded-full py-0.5 pr-1.5 pl-2 hover:bg-raised"
                  >
                    <span className="truncate">{title}</span>
                    <ChevronDown className="size-4 shrink-0 text-faint" />
                  </button>
                ) : (
                  <span className="truncate">{title}</span>
                )}
              </h1>
              {badges}
            </div>
            {subtitle && !large && <div className="truncate text-sm text-faint">{subtitle}</div>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
        </div>
        {below && <div className="mx-auto w-full max-w-4xl px-4 pb-3 sm:px-6">{below}</div>}
      </header>

      {large && (
        <div ref={bigTitle} className="mx-auto w-full max-w-4xl px-5 pt-2 pb-5 sm:px-7">
          <div className="text-[2.25rem] leading-tight font-semibold tracking-tight sm:text-[2.75rem]" role="heading" aria-level={1}>
            {title}
          </div>
          {subtitle && <div className="mt-1 text-faint">{subtitle}</div>}
        </div>
      )}
    </>
  );
}
