// Pure helpers for capture text. No imports, so node:test can run them directly.

export const INBOX_SLUG = "inbox";
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([INBOX_SLUG, "settings", "api", "new"]);
export const MAX_IDEA_LENGTH = 20_000;
/** Page size for "Load Older" in threads. */
export const OLDER_PAGE_SIZE = 100;

const SLASH_TOKEN = /^\/([A-Za-z0-9._-]+)(?:\s+|$)/;

export type ParsedCapture = {
  /** Lowercased project slug from a leading `/slug`, or null when none was typed. */
  slug: string | null;
  /** The idea text with the `/slug` token removed and outer whitespace trimmed. */
  body: string;
};

/** Splits `/slug rest of the idea` into a slug and body. A lone `/` or `/ text` has no slug. */
export function parseCapture(input: string): ParsedCapture {
  const text = input.replace(/\r\n?/g, "\n").trim();
  const match = SLASH_TOKEN.exec(text);
  if (!match) return { slug: null, body: text };
  return { slug: match[1].toLowerCase(), body: text.slice(match[0].length).trim() };
}

/** Turns a repo or project name into a slug: lowercase, `[a-z0-9._-]`, no leading or trailing separators. */
export function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^[-._]+|[-._]+$/g, "")
    .slice(0, 64);
}

/** Picks `base`, then `owner-base`, then `owner-base-2`... until the slug is free. */
export function uniqueSlug(base: string, owner: string, taken: ReadonlySet<string>): string {
  const first = slugify(base) || "project";
  if (!taken.has(first) && !RESERVED_SLUGS.has(first)) return first;
  const withOwner = slugify(`${owner}-${base}`) || `${first}-1`;
  if (!taken.has(withOwner) && !RESERVED_SLUGS.has(withOwner)) return withOwner;
  for (let n = 2; ; n++) {
    const candidate = `${withOwner}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

/** The `/partial` token being typed at the caret, or null when the caret is not inside a leading slash token. */
export function slashQueryAt(text: string, caret: number): string | null {
  const leading = text.length - text.trimStart().length;
  if (text[leading] !== "/") return null;
  const tokenEnd = text.slice(leading).search(/\s/);
  const end = tokenEnd === -1 ? text.length : leading + tokenEnd;
  if (caret <= leading || caret > end) return null;
  return text.slice(leading + 1, caret).toLowerCase();
}

/** Replaces the leading `/partial` token with `/slug ` and returns the new text and caret position. */
export function applySlashCompletion(text: string, slug: string): { text: string; caret: number } {
  const leading = text.length - text.trimStart().length;
  const rest = text.slice(leading);
  const tokenEnd = rest.search(/\s/);
  const after = tokenEnd === -1 ? "" : rest.slice(tokenEnd).replace(/^\s+/, "");
  const head = `/${slug} `;
  return { text: head + after, caret: head.length };
}

export type SlugCandidate = { slug: string; name: string };

/** Ranks projects for a slash query: slug prefix, then name prefix, then substring, then subsequence. */
export function rankSlugs<T extends SlugCandidate>(items: readonly T[], query: string, limit = 8): T[] {
  const q = query.toLowerCase();
  if (!q) return items.slice(0, limit);
  const scored: { item: T; score: number }[] = [];
  for (const item of items) {
    const slug = item.slug;
    const name = item.name.toLowerCase();
    let score: number;
    if (slug === q) score = 0;
    else if (slug.startsWith(q)) score = 1;
    else if (name.startsWith(q)) score = 2;
    else if (slug.includes(q) || name.includes(q)) score = 3;
    else if (isSubsequence(q, slug)) score = 4;
    else continue;
    scored.push({ item, score });
  }
  scored.sort((a, b) => a.score - b.score || a.item.slug.length - b.item.slug.length || a.item.slug.localeCompare(b.item.slug));
  return scored.slice(0, limit).map((entry) => entry.item);
}

function isSubsequence(needle: string, haystack: string): boolean {
  let i = 0;
  for (const ch of haystack) {
    if (ch === needle[i]) i++;
    if (i === needle.length) return true;
  }
  return needle.length === 0;
}

export type TextPart = { kind: "text"; value: string } | { kind: "link"; value: string; href: string };

const URL_PATTERN = /\bhttps?:\/\/[^\s<>"']+/gi;

function trimUrl(raw: string): string {
  let url = raw;
  for (;;) {
    const ch = url.at(-1);
    if (ch && ".,;:!?]}".includes(ch)) {
      url = url.slice(0, -1);
    } else if (ch === ")" && count(url, "(") < count(url, ")")) {
      // Drop a closing parenthesis only when it does not balance one inside the URL.
      url = url.slice(0, -1);
    } else {
      return url;
    }
  }
}

function count(text: string, ch: string): number {
  let n = 0;
  for (const c of text) if (c === ch) n++;
  return n;
}

/** Splits text into plain and link parts, leaving trailing punctuation outside the link. */
export function linkify(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const start = match.index ?? 0;
    const url = trimUrl(match[0]);
    if (start > last) parts.push({ kind: "text", value: text.slice(last, start) });
    parts.push({ kind: "link", value: url, href: url });
    last = start + url.length;
  }
  if (last < text.length) parts.push({ kind: "text", value: text.slice(last) });
  return parts;
}

export type HighlightPart = { text: string; match: boolean };

/** Splits text around case-insensitive matches of the query's words (two letters or more). */
export function highlightParts(text: string, query: string): HighlightPart[] {
  const words = [...new Set(query.toLowerCase().split(/\s+/).filter((word) => word.length >= 2))];
  if (words.length === 0 || !text) return [{ text, match: false }];
  const escaped = words.sort((a, b) => b.length - a.length).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts: HighlightPart[] = [];
  let last = 0;
  for (const found of text.matchAll(pattern)) {
    const start = found.index ?? 0;
    if (start > last) parts.push({ text: text.slice(last, start), match: false });
    parts.push({ text: found[0], match: true });
    last = start + found[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), match: false });
  return parts.length ? parts : [{ text, match: false }];
}
