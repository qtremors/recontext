"use client";

import { ChevronDown, Hash, Inbox } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { captureAction } from "@/app/actions";
import { ProjectPicker } from "@/components/ProjectPicker";
import { LoadingIndicator } from "@/components/LoadingIndicator";
import { Button, Sheet } from "@/components/ui";
import { INBOX_SLUG } from "@/lib/capture";
import type { ProjectOption } from "@/lib/data";

export function ShareForm({ initial, projects }: { initial: string; projects: ProjectOption[] }) {
  const router = useRouter();
  const [body, setBody] = useState(initial);
  const [target, setTarget] = useState(INBOX_SLUG);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    setError(null);
    startTransition(async () => {
      // The slug goes in front the same way the composer sends it.
      const result = await captureAction(`/${target} ${body}`, null);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.replace(result.data.project ? `/p/${result.data.project.slug}` : "/inbox");
    });
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 px-4 pb-10 sm:px-6">
      <button
        type="button"
        onClick={() => setPicking(true)}
        className="press flex h-14 w-full items-center gap-3 rounded-[20px] bg-row px-5 text-left"
      >
        <span className="text-faint">{target === INBOX_SLUG ? <Inbox className="size-5" /> : <Hash className="size-5" />}</span>
        <span className="flex-1">
          <span className="block text-xs text-faint">Save to</span>
          <span className={target === INBOX_SLUG ? "" : "font-mono text-sm"}>{target === INBOX_SLUG ? "Inbox" : `/${target}`}</span>
        </span>
        <ChevronDown className="size-5 text-faint" />
      </button>

      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={6}
        autoFocus
        aria-label="Idea text"
        placeholder="Nothing was shared. Type the idea here."
        className="auto-grow max-h-[55dvh] min-h-40 w-full resize-none rounded-[20px] bg-row px-5 py-4 text-base md:text-[15px] leading-relaxed outline-none placeholder:text-faint focus:ring-2 focus:ring-primary"
      />

      {error && (
        <p role="alert" className="px-2 text-sm text-error">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="text" onClick={() => router.replace("/inbox")}>
          Discard
        </Button>
        <Button onClick={save} disabled={pending || !body.trim()} icon={pending ? <LoadingIndicator size={18} label="Saving" /> : undefined}>
          {pending ? "Saving" : "Save"}
        </Button>
      </div>

      <Sheet open={picking} onClose={() => setPicking(false)} title="Save To" width="sm">
        {picking && (
          <ProjectPicker
            projects={projects}
            current={target}
            onPick={(slug) => {
              setTarget(slug);
              setPicking(false);
            }}
          />
        )}
      </Sheet>
    </div>
  );
}
