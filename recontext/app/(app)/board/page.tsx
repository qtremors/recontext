import type { Metadata } from "next";
import { Board } from "@/components/Board";
import { TopBar } from "@/components/TopBar";
import { getProjectOptions } from "@/lib/data";
import { boardIdeas, statusCounts } from "@/lib/services/ideas";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Board" };

/** Kanban across every project and the Inbox. */
export default async function BoardPage() {
  const user = await requireUser();
  const [ideas, counts, options] = await Promise.all([
    boardIdeas(user.id, "any"),
    statusCounts(user.id, "any"),
    getProjectOptions(user.id),
  ]);

  return (
    <>
      <TopBar
        titleOpensPalette
        title="Board"
        subtitle={`${counts.open} open · ${counts.in_progress} in progress · ${counts.done} done, across every project`}
      />
      <Board ideas={ideas} projects={options} />
    </>
  );
}
