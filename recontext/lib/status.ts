// Idea statuses and the filters built on them. No imports: shared by the database schema,
// services, API, MCP tools and client components.

export const IDEA_STATUSES = ["open", "in_progress", "done", "dropped"] as const;
export type IdeaStatus = (typeof IDEA_STATUSES)[number];

/** "active" is open plus in progress: the ideas still waiting on work. */
export const STATUS_FILTERS = ["active", "open", "in_progress", "done", "dropped", "all"] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

export const STATUS_LABEL: Record<IdeaStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  done: "Done",
  dropped: "Dropped",
};

export function isStatus(value: unknown): value is IdeaStatus {
  return typeof value === "string" && (IDEA_STATUSES as readonly string[]).includes(value);
}

export function parseStatusFilter(value: unknown, fallback: StatusFilter = "active"): StatusFilter {
  return typeof value === "string" && (STATUS_FILTERS as readonly string[]).includes(value) ? (value as StatusFilter) : fallback;
}

/** The statuses a filter lets through. */
export function statusesFor(filter: StatusFilter): readonly IdeaStatus[] {
  if (filter === "all") return IDEA_STATUSES;
  if (filter === "active") return ["open", "in_progress"];
  return [filter];
}

export function matchesFilter(status: IdeaStatus, filter: StatusFilter): boolean {
  return statusesFor(filter).includes(status);
}

/** Done and dropped ideas are closed: they carry a closedAt time. */
export function isClosed(status: IdeaStatus): boolean {
  return status === "done" || status === "dropped";
}

export const STATUS_ERROR = "Status must be open, in_progress, done or dropped.";
