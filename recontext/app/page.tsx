import { Bot, FolderGit2, MessageSquarePlus } from "lucide-react";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { SignInButton } from "@/components/SignInButton";
import { currentUser } from "@/lib/session";

const ERRORS: Record<string, string> = {
  unable_to_create_user: "This GitHub account isn't on the allow list.",
  access_denied: "GitHub sign-in was cancelled.",
};

const FEATURES = [
  {
    icon: <MessageSquarePlus className="size-5" />,
    title: "Type It",
    text: "/project idea, from any device.",
    tone: "bg-primary-container text-on-primary-container",
  },
  {
    icon: <FolderGit2 className="size-5" />,
    title: "Filed",
    text: "Your GitHub repos are the projects.",
    tone: "bg-secondary-container text-on-secondary-container",
  },
  {
    icon: <Bot className="size-5" />,
    title: "Picked Up",
    text: "Agents read and close ideas over MCP.",
    tone: "bg-tertiary-container text-on-tertiary-container",
  },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  if (await currentUser()) redirect("/inbox");
  const { error } = await searchParams;
  const codes = Array.isArray(error) ? error : error ? [error] : [];
  const message = codes.map((code) => ERRORS[code]).find(Boolean) ?? (codes.length ? "Sign-in didn't complete. Try again." : null);

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-[max(3rem,env(safe-area-inset-top))]">
      <div aria-hidden className="pointer-events-none absolute top-[-20%] left-1/2 size-[44rem] -translate-x-1/2 rounded-full bg-primary-container/35 blur-[120px]" />

      <div className="animate-rise relative flex w-full max-w-md flex-col items-center text-center">
        <Logo size={112} className="drop-shadow-[0_12px_40px_rgba(47,111,228,0.45)]" />
        <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl">ReConText</h1>
        <p className="mt-3 max-w-sm text-lg text-muted">Project ideas, filed by name, ready for your agents.</p>

        <div className="mt-10 w-full max-w-xs">
          <SignInButton />
        </div>
        {message && (
          <p role="alert" className="mt-4 w-full max-w-xs rounded-[16px] bg-error-container px-4 py-3 text-sm text-on-error-container">
            {message}
          </p>
        )}
      </div>

      <ul className="relative mt-14 grid w-full max-w-3xl gap-3 sm:grid-cols-3">
        {FEATURES.map((feature) => (
          <li key={feature.title} className="flex items-start gap-4 rounded-[24px] bg-row p-5 text-left sm:flex-col sm:gap-3">
            <span className={`flex size-11 shrink-0 items-center justify-center rounded-[14px] ${feature.tone}`}>{feature.icon}</span>
            <div>
              <h2 className="font-semibold">{feature.title}</h2>
              <p className="mt-0.5 text-sm text-faint">{feature.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
