// Light haptic feedback on devices that support it (Android Chrome). Follows Reduce Motion.

const PATTERNS = {
  /** A tap that did something: send, select. */
  tick: 8,
  /** A state change worth feeling: done, drop, undo. */
  confirm: [6, 40, 10],
  /** Something removed for good. */
  heavy: 18,
} satisfies Record<string, number | number[]>;

export function haptic(kind: keyof typeof PATTERNS = "tick"): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  navigator.vibrate(PATTERNS[kind]);
}
