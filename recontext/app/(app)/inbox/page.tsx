import type { Metadata } from "next";
import { Thread } from "@/components/Thread";
import { parseStatusFilter } from "@/lib/services/ideas";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [user, { status }] = await Promise.all([requireUser(), searchParams]);
  return <Thread userId={user.id} project={null} status={parseStatusFilter(status)} />;
}
