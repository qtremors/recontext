import { FolderSearch } from "lucide-react";
import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { EmptyState } from "@/components/ui";

export default function ProjectNotFound() {
  return (
    <>
      <TopBar title="Not Found" back="/projects" />
      <div className="flex flex-1 items-center justify-center">
        <EmptyState
          icon={<FolderSearch className="size-9" />}
          title="No Such Project"
          text="It may have been renamed or deleted. Sync repos in Settings if it's new."
          action={
            <Link href="/inbox" className="press inline-flex h-11 items-center rounded-full bg-secondary-container px-5 font-medium text-on-secondary-container">
              Go To Inbox
            </Link>
          }
        />
      </div>
    </>
  );
}
