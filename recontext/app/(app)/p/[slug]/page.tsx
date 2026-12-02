import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Thread } from "@/components/Thread";
import { parseStatusFilter } from "@/lib/services/ideas";
import { findProjectBySlug } from "@/lib/services/projects";
import { requireUser } from "@/lib/session";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ status?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: `/${decodeURIComponent(slug)}` };
}

export default async function ProjectPage({ params, searchParams }: Props) {
  const [user, { slug }, { status }] = await Promise.all([requireUser(), params, searchParams]);
  const project = await findProjectBySlug(user.id, decodeURIComponent(slug));
  if (!project) notFound();
  return <Thread userId={user.id} project={project} status={parseStatusFilter(status)} />;
}
