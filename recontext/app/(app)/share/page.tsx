import type { Metadata } from "next";
import { ShareForm } from "@/components/ShareForm";
import { TopBar } from "@/components/TopBar";
import { getProjectOptions } from "@/lib/data";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Share" };

type Params = { title?: string; text?: string; url?: string };

/** Web Share Target landing: shows what was shared and saves only when you confirm. */
export default async function SharePage({ searchParams }: { searchParams: Promise<Params> }) {
  const [user, params] = await Promise.all([requireUser(), searchParams]);
  const parts = [params.title, params.text, params.url]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .map((value) => value.trim().slice(0, 5000));
  // Apps often repeat the URL inside the text; keep each piece once.
  const initial = [...new Set(parts)].join("\n");
  const projects = await getProjectOptions(user.id);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <TopBar title="Save Shared Idea" subtitle="Pick a project, edit if needed, then save" />
      <ShareForm initial={initial} projects={projects} />
    </div>
  );
}
