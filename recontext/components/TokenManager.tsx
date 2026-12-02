"use client";

import { Check, Copy, KeyRound, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { createTokenAction, revokeTokenAction } from "@/app/actions";
import { RelativeTime } from "@/components/RelativeTime";

type TokenRow = { id: string; name: string; prefix: string; createdAt: string; lastUsedAt: string | null };

export function TokenManager({ origin, tokens }: { origin: string; tokens: TokenRow[] }) {
  const [name, setName] = useState("");
  const [created, setCreated] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const mcpUrl = `${origin}/api/mcp`;
  const token = created ?? "rct_YOUR_TOKEN";

  return (
    <>
      {tokens.map((t) => (
        <div key={t.id} className="flex items-center gap-3 px-4 py-3">
          <KeyRound className="size-4 shrink-0 text-muted" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{t.name}</div>
            <div className="text-xs text-muted">
              <span className="font-mono">{t.prefix}…</span> ·{" "}
              {t.lastUsedAt ? (
                <>
                  Used <RelativeTime iso={t.lastUsedAt} />
                </>
              ) : (
                "Never used"
              )}
            </div>
          </div>
          <RevokeButton id={t.id} name={t.name} />
        </div>
      ))}

      <form
        className="flex flex-col gap-1 px-4 py-3"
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
        <div className="flex gap-2">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Token name, e.g. Claude Code"
            aria-label="Token name"
            maxLength={60}
            className="min-w-0 flex-1 rounded-2xl border border-border bg-bg px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-accent"
          />
          <button
            type="submit"
            disabled={pending || !name.trim()}
            className="flex items-center gap-1 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-fg disabled:opacity-50"
          >
            <Plus className="size-4" />
            Create
          </button>
        </div>
        {error && (
          <span role="alert" className="text-xs text-danger">
            {error}
          </span>
        )}
      </form>

      {created && (
        <div className="space-y-2 bg-warn-soft px-4 py-3">
          <p className="text-sm font-medium text-warn">Copy this token now. It won&apos;t be shown again.</p>
          <CopyBlock value={created} />
        </div>
      )}

      <div className="space-y-3 px-4 py-4 text-sm">
        <div>
          <div className="mb-1 font-medium">Claude Code</div>
          <CopyBlock value={`claude mcp add --transport http --scope user recontext ${mcpUrl} --header "Authorization: Bearer ${token}"`} />
        </div>
        <div>
          <div className="mb-1 font-medium">MCP Config (JSON)</div>
          <CopyBlock
            value={JSON.stringify(
              { mcpServers: { recontext: { type: "http", url: mcpUrl, headers: { Authorization: `Bearer ${token}` } } } },
              null,
              2,
            )}
          />
        </div>
        <div>
          <div className="mb-1 font-medium">REST</div>
          <CopyBlock
            value={`curl -X POST ${origin}/api/v1/ideas -H "Authorization: Bearer ${token}" -H "Content-Type: application/json" -d '{"text":"/recontext try the API"}'`}
          />
        </div>
      </div>
    </>
  );
}

function RevokeButton({ id, name }: { id: string; name: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      aria-label={`Revoke ${name}`}
      title="Revoke"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(`Revoke "${name}"? Agents using it lose access.`)) return;
        startTransition(async () => {
          const result = await revokeTokenAction(id);
          if (!result.ok) window.alert(result.error);
        });
      }}
      className="rounded-full p-2 text-muted hover:bg-danger-soft hover:text-danger disabled:opacity-50"
    >
      <Trash2 className="size-4" />
    </button>
  );
}

function CopyBlock({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-2xl bg-bg py-3 pr-12 pl-3 font-mono text-xs leading-5 whitespace-pre-wrap break-all">
        {value}
      </pre>
      <button
        type="button"
        aria-label="Copy"
        title="Copy"
        onClick={() =>
          navigator.clipboard.writeText(value).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          })
        }
        className="absolute top-2 right-2 rounded-full p-1.5 text-muted hover:bg-surface-2"
      >
        {copied ? <Check className="size-4 text-done" /> : <Copy className="size-4" />}
      </button>
    </div>
  );
}
