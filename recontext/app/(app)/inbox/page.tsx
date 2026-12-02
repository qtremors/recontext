import type { Metadata } from "next";
import { Thread } from "@/components/Thread";
import { parseView } from "@/components/ViewToggle";
import { parseStatusFilter } from "@/lib/services/ideas";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ status?: string; view?: string }> }) {
  const [user, { status, view }] = await Promise.all([requireUser(), searchParams]);
  return <Thread userId={user.id} project={null} status={parseStatusFilter(status)} view={parseView(view)} />;
}
