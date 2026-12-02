"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { GithubIcon } from "./icons";

export function SignInButton() {
  const [pending, setPending] = useState(false);

  async function signIn() {
    setPending(true);
    const result = await authClient.signIn.social({
      provider: "github",
      callbackURL: "/inbox",
      errorCallbackURL: "/?error=signin",
    });
    if (result.error) setPending(false);
  }

  return (
    <button
      type="button"
      onClick={signIn}
      disabled={pending}
      className="flex w-full items-center justify-center gap-2 rounded-full bg-text px-5 py-3 font-medium text-bg transition hover:opacity-90 disabled:opacity-60"
    >
      <GithubIcon className="size-5" />
      {pending ? "Opening GitHub…" : "Sign In With GitHub"}
    </button>
  );
}
