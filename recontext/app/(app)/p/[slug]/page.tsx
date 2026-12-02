import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Thread } from "@/components/Thread";
import { parseView } from "@/components/ViewToggle";
import { getProjects } from "@/lib/data";
import { parseStatusFilter } from "@/lib/services/ideas";
import { requireUser } from "@/lib/session";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ status?: string; view?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: `/${decodeURIComponent(slug)}` };
}

export default async function ProjectPage({ params, searchParams }: Props) {
  const [user, { slug }, { status, view }] = await Promise.all([requireUser(), params, searchParams]);
  // Reuses the list the layout already loaded in this request instead of another query.
  const projects = await getProjects(user.id);
  const project = projects.find((p) => p.slug === decodeURIComponent(slug).toLowerCase());
  if (!project) notFound();
  return <Thread userId={user.id} project={project} status={parseStatusFilter(status)} view={parseView(view)} />;
}
