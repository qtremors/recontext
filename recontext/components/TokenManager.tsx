"use client";

import { Check, Copy, KeyRound, Plus, Terminal, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { createTokenAction, revokeTokenAction } from "@/app/actions";
import { RelativeTime } from "@/components/RelativeTime";
import { ConfirmDialog, IconBadge, IconButton } from "@/components/ui";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";

type TokenRow = { id: string; name: string; prefix: string; createdAt: string; lastUsedAt: string | null };

type Snippet = "claude" | "json" | "curl";
const SNIPPETS: { value: Snippet; label: string }[] = [
  { value: "claude", label: "Claude Code" },
  { value: "json", label: "MCP JSON" },
  { value: "curl", label: "REST" },
];

export function TokenManager({ origin, tokens }: { origin: string; tokens: TokenRow[] }) {
  const [name, setName] = useState("");
  const [created, setCreated] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [snippet, setSnippet] = useState<Snippet>("claude");
  const [pending, startTransition] = useTransition();
  const mcpUrl = `${origin}/api/mcp`;
  const token = created ?? "rct_YOUR_TOKEN";

  const snippets: Record<Snippet, string> = {
    claude: `claude mcp add --transport http --scope user recontext ${mcpUrl} --header "Authorization: Bearer ${token}"`,
    json: JSON.stringify(
      { mcpServers: { recontext: { type: "http", url: mcpUrl, headers: { Authorization: `Bearer ${token}` } } } },
      null,
      2,
    ),
    curl: `curl -X POST ${origin}/api/v1/ideas -H "Authorization: Bearer ${token}" -H "Content-Type: application/json" -d '{"text":"/recontext try the API"}'`,
  };

  return (
    <>
      {tokens.map((t) => (
        <TokenItem key={t.id} token={t} />
      ))}

      <form
        className="flex min-h-[72px] flex-col justify-center gap-1 px-5 py-3"
        onSubmit={(event) => {
          event.preventDefault();
          startTransition(async () => {
            const result = await createTokenAction(name);
            if (result.ok) {
              setCreated(result.data.token);
              setName("");
              setError(null);
            } else {
              setError(result.error);
            }
          });
        }}
      >
        <div className="flex items-center gap-4">
          <IconBadge tone={1}>
            <KeyRound className="size-5" />
          </IconBadge>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="New token, e.g. Claude Code"
            aria-label="Token name"
            maxLength={60}
            className="h-11 min-w-0 flex-1 rounded-[16px] bg-raised-2 px-4 text-base md:text-[15px] outline-none placeholder:text-faint focus:ring-2 focus:ring-primary"
          />
          <IconButton label="Create token" tone="primary" type="submit" disabled={pending || !name.trim()}>
            <Plus className="size-5" />
          </IconButton>
        </div>
        {error && (
          <span role="alert" className="pl-14 text-xs text-error">
            {error}
          </span>
        )}
      </form>

      {created && (
        <div className="space-y-2 !bg-tertiary-container px-5 py-4 text-on-tertiary-container">
          <p className="text-sm font-medium">Copy this token now. It won&apos;t be shown again.</p>
          <CopyBlock value={created} tone="tertiary" />
        </div>
      )}

      <div className="space-y-3 px-5 py-4">
        <div className="flex items-center gap-4">
          <IconBadge tone={2}>
            <Terminal className="size-5" />
          </IconBadge>
          <div className="min-w-0 flex-1">
            <div className="font-medium">Connect</div>
            <div className="text-sm text-faint">{created ? "Your new token is filled in." : "Create a token, then paste one of these."}</div>
          </div>
        </div>
        <div className="flex gap-0.5" role="tablist" aria-label="Snippet">
          {SNIPPETS.map((option, index) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={snippet === option.value}
              onClick={() => setSnippet(option.value)}
              className={cn(
                "press h-9 flex-1 px-3 text-sm font-medium",
                index === 0 ? "rounded-l-full rounded-r-md" : index === SNIPPETS.length - 1 ? "rounded-l-md rounded-r-full" : "rounded-md",
                snippet === option.value ? "bg-secondary-container text-on-secondary-container" : "bg-raised-2 text-muted hover:text-text",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <CopyBlock value={snippets[snippet]} />
      </div>
    </>
  );
}

function TokenItem({ token }: { token: TokenRow }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <div className={cn("flex min-h-16 items-center gap-4 px-5 py-3", pending && "opacity-50")}>
      <span className="flex size-10 items-center justify-center rounded-full bg-raised-2 text-faint">
        <KeyRound className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{token.name}</div>
        <div className="truncate text-xs text-faint">
          <span className="font-mono">{token.prefix}…</span> ·{" "}
          {token.lastUsedAt ? (
            <>
              used <RelativeTime iso={token.lastUsedAt} />
            </>
          ) : (
            "never used"
          )}
        </div>
      </div>
      <IconButton label={`Revoke ${token.name}`} tone="danger" size="sm" onClick={() => setConfirming(true)}>
        <Trash2 className="size-4" />
      </IconButton>
      <ConfirmDialog
        open={confirming}
        title={`Revoke "${token.name}"?`}
        message="Agents using this token lose access right away."
        confirmLabel="Revoke"
        onClose={() => setConfirming(false)}
        onConfirm={() => startTransition(async () => void (await revokeTokenAction(token.id)))}
      />
    </div>
  );
}

function CopyBlock({ value, tone }: { value: string; tone?: "tertiary" }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative">
      <pre
        className={cn(
          "overflow-x-auto rounded-[16px] py-3 pr-14 pl-4 font-mono text-xs leading-5 break-all whitespace-pre-wrap",
          tone === "tertiary" ? "bg-black/30" : "bg-bg",
        )}
      >
        {value}
      </pre>
      <IconButton
        label={copied ? "Copied" : "Copy"}
        size="sm"
        onClick={() =>
          copyText(value).then((ok) => {
            if (!ok) return;
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          })
        }
        className="absolute top-1.5 right-1.5"
      >
        {copied ? <Check className="size-4 text-primary" /> : <Copy className="size-4" />}
      </IconButton>
    </div>
  );
}
