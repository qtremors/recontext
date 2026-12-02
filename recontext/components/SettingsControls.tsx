"use client";

import { LogOut, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createProjectAction, deleteProjectAction, syncReposAction } from "@/app/actions";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";

export function SignOutButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await authClient.signOut();
          router.replace("/");
          router.refresh();
        })
      }
      className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm hover:bg-surface-2 disabled:opacity-50"
    >
      <LogOut className="size-4" />
      Sign Out
    </button>
  );
}

export function SyncReposButton() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await syncReposAction();
            setMessage(
              result.ok
                ? { text: `${result.data.added} new, ${result.data.missing} gone`, error: false }
                : { text: result.error, error: true },
            );
          })
        }
        className="flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-fg disabled:opacity-60"
      >
        <RefreshCw className={cn("size-4", pending && "animate-spin")} />
        {pending ? "Syncing" : "Sync Now"}
      </button>
      {message && <span className={cn("text-xs", message.error ? "text-danger" : "text-muted")}>{message.text}</span>}
    </div>
  );
}

export function NewProjectForm() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="flex w-full flex-col gap-1"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await createProjectAction(name);
          if (result.ok) {
            setName("");
            setError(null);
          } else {
            setError(result.error);
          }
        });
      }}
    >
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="New project name"
          aria-label="New project name"
          maxLength={100}
          className="min-w-0 flex-1 rounded-2xl border border-border bg-bg px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-accent"
        />
        <button
          type="submit"
          disabled={pending || !name.trim()}
          className="flex items-center gap-1 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-fg disabled:opacity-50"
        >
          <Plus className="size-4" />
          Add
        </button>
      </div>
      {error && (
        <span role="alert" className="text-xs text-danger">
          {error}
        </span>
      )}
    </form>
  );
}

export function DeleteProjectButton({ id, slug, ideaCount }: { id: string; slug: string; ideaCount: number }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      aria-label={`Delete /${slug}`}
      title="Delete"
      disabled={pending}
      onClick={() => {
        const note = ideaCount > 0 ? ` Its ${ideaCount} ideas move to the Inbox.` : "";
        if (!window.confirm(`Delete /${slug}?${note}`)) return;
        startTransition(async () => {
          const result = await deleteProjectAction(id);
          if (!result.ok) window.alert(result.error);
        });
      }}
      className="rounded-full p-2 text-muted hover:bg-danger-soft hover:text-danger disabled:opacity-50"
    >
      <Trash2 className="size-4" />
    </button>
  );
}
