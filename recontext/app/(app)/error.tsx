"use client";

import { CloudOff, RotateCcw } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { Button, EmptyState } from "@/components/ui";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <>
      <TopBar title="ReConText" />
      <div className="flex flex-1 items-center justify-center">
        <EmptyState
          icon={<CloudOff className="size-9" />}
          title="Couldn't Load This"
          text="The database or GitHub didn't answer in time. Your ideas are safe."
          action={
            <Button variant="tonal" icon={<RotateCcw className="size-4" />} onClick={reset}>
              Try Again
            </Button>
          }
        />
      </div>
    </>
  );
}
