import { TopBar } from "@/components/TopBar";
import { cn } from "@/lib/cn";

// Loading placeholders shaped like the page they stand in for. The top bar is the real one,
// so the menu button works while the page loads.

function Bone({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton", className)} />;
}

function Busy({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col" role="status" aria-busy="true" aria-label={label}>
      {children}
    </div>
  );
}

const BUBBLES = [
  { width: "w-2/3", height: "h-16", agent: false },
  { width: "w-1/2", height: "h-12", agent: false },
  { width: "w-3/5", height: "h-20", agent: true },
  { width: "w-2/5", height: "h-12", agent: false },
  { width: "w-3/4", height: "h-16", agent: false },
];

function BubbleBones({ align }: { align: "chat" | "list" }) {
  return BUBBLES.map((bubble, index) => (
    <Bone
      key={index}
      className={cn(
        "max-w-xl rounded-[22px]",
        bubble.width,
        bubble.height,
        align === "chat" && bubble.agent ? "self-start rounded-bl-md" : "self-end rounded-br-md",
      )}
    />
  ));
}

/** Inbox and project threads: title, status filter, bubbles from the bottom, composer. */
export function ThreadSkeleton() {
  return (
    <Busy label="Loading ideas">
      <TopBar
        title={<Bone className="h-6 w-36 rounded-full" />}
        subtitle={<Bone className="mt-1.5 h-3.5 w-52 rounded-full" />}
        below={
          <div className="flex gap-0.5">
            {["rounded-l-full rounded-r-md", "rounded-md", "rounded-md", "rounded-l-md rounded-r-full"].map((shape, i) => (
              <Bone key={i} className={cn("h-9 w-20", shape)} />
            ))}
          </div>
        }
      />
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-end gap-1.5 overflow-hidden px-3 py-4 sm:px-6">
        <Bone className="mx-auto mb-1 h-6 w-20 rounded-full" />
        <BubbleBones align="chat" />
      </div>
      <div className="mx-auto w-full max-w-4xl px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        <div className="flex items-center gap-2 rounded-[28px] bg-row p-1.5">
          <Bone className="h-10 w-24 rounded-full" />
          <div className="flex-1" />
          <Bone className="size-10 rounded-full" />
        </div>
      </div>
    </Busy>
  );
}

/** Search: real title, the pill field, then results reading top-down. */
export function SearchSkeleton() {
  return (
    <Busy label="Searching">
      <TopBar title="Search" subtitle={<Bone className="mt-1.5 h-3.5 w-24 rounded-full" />} below={<Bone className="h-12 rounded-full" />} />
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-1.5 overflow-hidden px-3 py-4 sm:px-6">
        <BubbleBones align="list" />
      </div>
    </Busy>
  );
}

function GroupBones({ rows, label }: { rows: number; label: string }) {
  return (
    <section>
      <div className="px-4 text-sm font-medium text-primary">{label}</div>
      <div className="group-connected mt-3">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex min-h-[72px] items-center gap-4 px-5 py-3">
            <Bone className="size-10 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Bone className="h-4 w-1/3 rounded-full" />
              <Bone className="h-3 w-1/2 rounded-full" />
            </div>
            {i === 0 && <Bone className="h-9 w-20 rounded-full" />}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Settings: profile card and the grouped sections with their real headings. */
export function SettingsSkeleton() {
  return (
    <Busy label="Loading settings">
      <div className="min-h-0 flex-1 overflow-hidden">
        <TopBar title="Settings" subtitle="Account, repos, projects and agent access" large />
        <div className="mx-auto w-full max-w-2xl space-y-7 px-4 pb-16 sm:px-6">
          <div className="flex items-center gap-4 rounded-[28px] bg-row p-5">
            <Bone className="size-16 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Bone className="h-5 w-40 rounded-full" />
              <Bone className="h-3.5 w-24 rounded-full" />
            </div>
            <Bone className="h-9 w-24 rounded-full" />
          </div>
          <GroupBones label="GitHub" rows={1} />
          <GroupBones label="Other Projects" rows={2} />
          <GroupBones label="Agent Access" rows={3} />
        </div>
      </div>
    </Busy>
  );
}

/** Share: destination row and the text block. */
export function ShareSkeleton() {
  return (
    <Busy label="Loading">
      <TopBar title="Save Shared Idea" />
      <div className="mx-auto w-full max-w-2xl space-y-4 px-4 sm:px-6">
        <Bone className="h-14 rounded-[20px]" />
        <Bone className="h-40 rounded-[20px]" />
        <div className="flex justify-end gap-2">
          <Bone className="h-11 w-24 rounded-full" />
          <Bone className="h-11 w-20 rounded-full" />
        </div>
      </div>
    </Busy>
  );
}

/** Board: columns with a few cards each, the Open column with its add field. */
export function BoardSkeleton() {
  const cards = [3, 2, 2];
  return (
    <Busy label="Loading board">
      <TopBar title="Board" subtitle={<Bone className="mt-1.5 h-3.5 w-56 rounded-full" />} />
      <div className="flex shrink-0 justify-end px-4 pb-2 sm:px-6">
        <Bone className="h-8 w-40 rounded-full" />
      </div>
      <div className="flex min-h-0 flex-1 gap-3 overflow-hidden px-3 pb-4 sm:px-6">
        {cards.map((count, column) => (
          <div key={column} className="flex w-[86vw] max-w-sm shrink-0 flex-col gap-2 rounded-[28px] bg-row p-3 sm:w-80 lg:w-auto lg:max-w-none lg:flex-1">
            <Bone className="mx-2 mt-1 mb-1 h-5 w-28 rounded-full" />
            {column === 0 && <Bone className="h-12 rounded-[20px]" />}
            {Array.from({ length: count }, (_, i) => (
              <Bone key={i} className={cn("rounded-[20px]", i % 2 ? "h-20" : "h-28")} />
            ))}
          </div>
        ))}
      </div>
    </Busy>
  );
}

/** Projects screen: filter field and connected rows. */
export function ProjectsSkeleton() {
  return (
    <Busy label="Loading projects">
      <TopBar title="Projects" subtitle={<Bone className="mt-1.5 h-3.5 w-44 rounded-full" />} />
      <div className="mx-auto w-full max-w-2xl px-4 sm:px-6">
        <Bone className="h-12 rounded-full" />
        <Bone className="mt-6 mb-3 ml-4 h-4 w-24 rounded-full" />
        <div className="group-connected">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex min-h-[68px] items-center gap-3 px-5 py-3">
              <div className="flex-1 space-y-2">
                <Bone className="h-4 w-1/3 rounded-full" />
                <Bone className="h-3 w-1/2 rounded-full" />
              </div>
              <Bone className="size-5 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </Busy>
  );
}
