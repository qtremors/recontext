"use client";

import { useState } from "react";
import { LoadingIndicator } from "@/components/LoadingIndicator";
import { Button } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { GithubIcon } from "./icons";

export function SignInButton() {
  const [pending, setPending] = useState(false);

  async function signIn() {
    setPending(true);
    const result = await authClient.signIn.social({
      provider: "github",
      callbackURL: "/inbox",
      errorCallbackURL: "/",
    });
    if (result.error) setPending(false);
  }

  return (
    <Button
      onClick={signIn}
      disabled={pending}
      className="h-14 w-full text-base"
      icon={pending ? <LoadingIndicator size={22} label="Opening GitHub" /> : <GithubIcon className="size-5" />}
    >
      {pending ? "Opening GitHub" : "Sign In With GitHub"}
    </Button>
  );
}
