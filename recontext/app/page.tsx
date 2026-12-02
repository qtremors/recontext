import Image from "next/image";
import { redirect } from "next/navigation";
import { SignInButton } from "@/components/SignInButton";
import { currentUser } from "@/lib/session";

const ERRORS: Record<string, string> = {
  signin: "Sign-in failed or this GitHub account is not on the allow list.",
};

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentUser()) redirect("/inbox");
  const { error } = await searchParams;

  return (
    <main className="flex min-h-full items-center justify-center px-6 py-16">
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <Image src="/recontext.png" alt="" width={96} height={96} priority />
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">ReConText</h1>
        <p className="mt-2 text-muted">
          Type <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-sm text-text">/project idea</code>.
          Your agents pick it up over MCP.
        </p>
        <div className="mt-8 w-full">
          <SignInButton />
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {ERRORS[error] ?? ERRORS.signin}
          </p>
        )}
      </div>
    </main>
  );
}
