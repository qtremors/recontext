"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

// Shared building blocks. Screens use these instead of styling buttons and dialogs by hand.

type ButtonVariant = "filled" | "tonal" | "text" | "danger" | "outline";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  filled: "bg-primary text-on-primary hover:brightness-110",
  tonal: "bg-secondary-container text-on-secondary-container hover:brightness-110",
  text: "text-primary hover:bg-primary/10",
  danger: "bg-error text-on-error hover:brightness-110",
  outline: "border border-line text-text hover:bg-raised",
};

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  icon?: React.ReactNode;
  size?: "md" | "sm";
};

export function Button({ variant = "filled", icon, size = "md", className, children, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "press inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap select-none disabled:pointer-events-none disabled:opacity-40",
        size === "md" ? "h-11 px-5 text-[15px]" : "h-9 px-4 text-sm",
        BUTTON_VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}

type IconButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  tone?: "default" | "primary" | "danger";
  size?: "md" | "sm";
};

export function IconButton({ label, tone = "default", size = "md", className, children, type = "button", ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "press inline-flex shrink-0 items-center justify-center rounded-full disabled:pointer-events-none disabled:opacity-40",
        size === "md" ? "size-11" : "size-9",
        tone === "default" && "text-muted hover:bg-raised hover:text-text",
        tone === "primary" && "bg-primary text-on-primary hover:brightness-110",
        tone === "danger" && "text-muted hover:bg-error-container hover:text-on-error-container",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  /** Accessible name when the sheet shows no title. */
  label?: string;
  /** Desktop width. Phones always get a full-width bottom sheet. */
  width?: "sm" | "md" | "lg";
  /** Desktop placement: centered, or near the top for a command palette. */
  placement?: "center" | "top";
  children: React.ReactNode;
};

/**
 * A modal that is a bottom sheet on phones and a dialog on wider screens.
 * Built on <dialog>, so focus trapping, Escape and the backdrop come from the browser.
 */
export function Sheet({ open, onClose, title, label, width = "md", placement = "center", children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // A click that lands on the dialog element itself is a click on the backdrop.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      aria-label={title ?? label}
      className={cn(
        "fixed inset-x-0 bottom-0 m-0 mt-auto max-h-[88dvh] w-full max-w-none overflow-hidden rounded-t-[28px] bg-raised p-0 text-text shadow-2xl",
        "md:inset-0 md:mx-auto md:max-h-[80dvh] md:rounded-[28px]",
        placement === "center" ? "md:my-auto" : "md:mt-[12vh] md:mb-auto",
        width === "sm" && "md:max-w-sm",
        width === "md" && "md:max-w-lg",
        width === "lg" && "md:max-w-2xl",
        open && "animate-sheet md:animate-rise",
      )}
    >
      {open && (
        <div className="flex max-h-[inherit] flex-col pb-[env(safe-area-inset-bottom)]">
          <div aria-hidden className="mx-auto mt-3 h-1 w-9 shrink-0 rounded-full bg-raised-2 md:hidden" />
          {title && <h2 className="shrink-0 px-6 pt-4 pb-2 text-lg font-semibold md:pt-6">{title}</h2>}
          {children}
        </div>
      )}
    </dialog>
  );
}

type ConfirmProps = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
};

/** Destructive confirmation that says what will happen. */
export function ConfirmDialog({ open, title, message, confirmLabel, onConfirm, onClose }: ConfirmProps) {
  return (
    <Sheet open={open} onClose={onClose} title={title} width="sm">
      <p className="px-6 text-muted">{message}</p>
      <div className="flex justify-end gap-2 px-6 pt-6 pb-6">
        <Button variant="text" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Sheet>
  );
}

/** A menu row inside a Sheet. */
export function SheetItem({
  icon,
  onClick,
  tone = "default",
  hint,
  children,
}: {
  icon: React.ReactNode;
  onClick: () => void;
  tone?: "default" | "danger";
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-14 w-full items-center gap-4 px-6 text-left text-[15px] transition-colors hover:bg-raised-2 active:bg-raised-2",
        tone === "danger" && "text-error",
      )}
    >
      <span className={cn("shrink-0", tone === "danger" ? "text-error" : "text-muted")}>{icon}</span>
      <span className="flex-1">{children}</span>
      {hint && <span className="text-sm text-faint">{hint}</span>}
    </button>
  );
}

export type SegmentOption = { value: string; label: string; count?: number; href: string };

/** Connected toggle buttons for one-of-a-few choices, rendered as links. */
export function Segmented({ options, value, label }: { options: SegmentOption[]; value: string; label: string }) {
  return (
    <nav aria-label={label} className="flex gap-0.5 overflow-x-auto [scrollbar-width:none]">
      {options.map((option, index) => {
        const active = option.value === value;
        return (
          <Link
            key={option.value}
            href={option.href}
            replace
            scroll={false}
            aria-current={active ? "page" : undefined}
            className={cn(
              // Phones: equal shares of the width so every option fits; wider screens: natural width.
              "press flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 px-2 text-sm font-medium whitespace-nowrap transition-colors sm:h-9 sm:flex-none sm:px-4",
              index === 0 ? "rounded-l-full rounded-r-md" : index === options.length - 1 ? "rounded-l-md rounded-r-full" : "rounded-md",
              active ? "bg-secondary-container text-on-secondary-container" : "bg-row text-muted hover:bg-raised hover:text-text",
            )}
          >
            {option.label}
            {option.count !== undefined && <span className="tabular-nums opacity-70">{option.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

/** Nine-lobed "cookie" outline, the expressive shape behind empty-state icons. */
const COOKIE_PATH = (() => {
  const points: string[] = [];
  const steps = 180;
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const radius = 46 + 4 * Math.cos(9 * angle);
    points.push(`${(50 + radius * Math.cos(angle)).toFixed(2)},${(50 + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return `M${points.join("L")}Z`;
})();

export function ShapeBadge({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative flex size-24 items-center justify-center text-on-primary-container", className)}>
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 size-full fill-primary-container">
        <path d={COOKIE_PATH} />
      </svg>
      <span className="relative">{children}</span>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  text?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="animate-fade flex flex-col items-center px-6 py-12 text-center">
      <ShapeBadge>{icon}</ShapeBadge>
      <h2 className="mt-5 text-lg font-semibold">{title}</h2>
      {text && <p className="mt-1 max-w-xs text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

const BADGE_TONES = [
  "bg-primary-container text-on-primary-container",
  "bg-secondary-container text-on-secondary-container",
  "bg-tertiary-container text-on-tertiary-container",
] as const;

/** Round tinted icon badge for leading row icons. The same key always gets the same tone. */
export function IconBadge({ tone, children }: { tone: 0 | 1 | 2; children: React.ReactNode }) {
  return <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", BADGE_TONES[tone])}>{children}</span>;
}

/**
 * M3 Expressive switch: a real role="switch" button. The thumb grows when on (and while
 * pressed) and springs across the track.
 */
export function Switch({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "group/switch relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full border-2 transition-colors duration-200",
        checked ? "border-primary bg-primary" : "border-faint bg-raised-2",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-1/2 -translate-y-1/2 rounded-full transition-all duration-[var(--spring-duration)] ease-[var(--spring)]",
          checked
            ? "left-[22px] size-6 bg-on-primary group-active/switch:left-[20px] group-active/switch:size-7"
            : "left-1.5 size-4 bg-faint group-active/switch:left-0.5 group-active/switch:size-7",
        )}
      />
    </button>
  );
}
