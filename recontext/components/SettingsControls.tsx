"use client";

import { Download, Hash, LogOut, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createProjectAction, deleteProjectAction, syncReposAction } from "@/app/actions";
import { LoadingIndicator } from "@/components/LoadingIndicator";
import { Button, ConfirmDialog, IconButton } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";

export function SignOutButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      icon={<LogOut className="size-4" />}
      onClick={() =>
        startTransition(async () => {
          await authClient.signOut();
          router.replace("/");
          router.refresh();
        })
      }
    >
      Sign Out
    </Button>
  );
}

export function SyncReposButton() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <Button
        variant="tonal"
        size="sm"
        disabled={pending}
        icon={pending ? <LoadingIndicator size={18} label="Syncing" /> : <RefreshCw className="size-4" />}
        onClick={() =>
          startTransition(async () => {
            const result = await syncReposAction();
            setMessage(
              result.ok
                ? { text: result.data.added || result.data.missing ? `${result.data.added} new, ${result.data.missing} gone` : "Up to date", error: false }
                : { text: result.error, error: true },
            );
          })
        }
      >
        {pending ? "Syncing" : "Sync"}
      </Button>
      {message && <span className={cn("max-w-40 text-right text-xs", message.error ? "text-error" : "text-faint")}>{message.text}</span>}
    </div>
  );
}

export function NewProjectForm() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="flex min-w-0 flex-1 flex-col gap-1"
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
          className="h-11 min-w-0 flex-1 rounded-[16px] bg-raised-2 px-4 text-base md:text-[15px] outline-none placeholder:text-faint focus:ring-2 focus:ring-primary"
        />
        <IconButton label="Add project" tone="primary" type="submit" disabled={pending || !name.trim()}>
          <Plus className="size-5" />
        </IconButton>
      </div>
      {error && (
        <span role="alert" className="px-1 text-xs text-error">
          {error}
        </span>
      )}
    </form>
  );
}

export function ProjectRow({ id, slug, ideaCount }: { id: string; slug: string; ideaCount: number }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className={cn("flex min-h-16 items-center gap-4 px-5 py-3", pending && "opacity-50")}>
      <span className="flex size-10 items-center justify-center rounded-full bg-raised-2 text-faint">
        <Hash className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate font-mono text-sm">/{slug}</div>
        <div className="text-xs text-faint">{error ?? `${ideaCount} ${ideaCount === 1 ? "idea" : "ideas"}`}</div>
      </div>
      <IconButton label={`Delete /${slug}`} tone="danger" size="sm" onClick={() => setConfirming(true)}>
        <Trash2 className="size-4" />
      </IconButton>
      <ConfirmDialog
        open={confirming}
        title={`Delete /${slug}?`}
        message={ideaCount > 0 ? `Its ${ideaCount} ${ideaCount === 1 ? "idea moves" : "ideas move"} to the Inbox.` : "It has no ideas."}
        confirmLabel="Delete"
        onClose={() => setConfirming(false)}
        onConfirm={() =>
          startTransition(async () => {
            const result = await deleteProjectAction(id);
            if (!result.ok) setError(result.error);
          })
        }
      />
    </div>
  );
}

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Offers the browser's install prompt where it exists; otherwise says how to install. */
export function InstallRow({ icon }: { icon: React.ReactNode }) {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  return (
    <div className="flex min-h-[72px] items-center gap-4 px-5 py-3">
      {icon}
      <div className="min-w-0 flex-1">
        <div className="font-medium">Install App</div>
        <div className="text-sm text-faint">
          {installed
            ? "Installed"
            : prompt
              ? "Opens like an app and adds Share to ReConText on Android"
              : "Use your browser's Install or Add to Home Screen"}
        </div>
      </div>
      {prompt && !installed && (
        <Button
          variant="tonal"
          size="sm"
          icon={<Download className="size-4" />}
          onClick={async () => {
            await prompt.prompt();
            const choice = await prompt.userChoice;
            if (choice.outcome === "accepted") setInstalled(true);
            setPrompt(null);
          }}
        >
          Install
        </Button>
      )}
    </div>
  );
}
