"use client";

import { useState, type FormEvent } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import { Button, Card, Field, Input } from "@/components/ui";
import { Wordmark } from "@/components/Brand";

type Status = "idle" | "sending" | "sent" | "google";

export function SignInForm() {
  const { signIn } = useAuthActions();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleMagicLink(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus("sending");
    try {
      await signIn("resend", { email, redirectTo: "/dashboard" });
      setStatus("sent");
    } catch {
      setStatus("idle");
      setError("Could not send the sign-in email. Check the address and try again.");
    }
  }

  async function handleGoogle() {
    setError(null);
    setStatus("google");
    try {
      await signIn("google", { redirectTo: "/dashboard" });
    } catch {
      setStatus("idle");
      setError("Could not start Google sign-in. Try again.");
    }
  }

  if (status === "sent") {
    return (
      <Card className="w-full max-w-sm p-8">
        <Wordmark className="mb-6 text-[15px]" />
        <h1 className="text-ink text-xl font-semibold">Check your email</h1>
        <p className="text-muted mt-2 text-sm">
          We sent a sign-in link to {email}. It expires in 15 minutes.
        </p>
        <button
          type="button"
          onClick={() => {
            setStatus("idle");
            setEmail("");
          }}
          className="text-accent hover:text-accent-hover mt-4 text-sm font-medium transition-colors"
        >
          Use a different email
        </button>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-sm p-8">
      <Wordmark className="mb-6 text-[15px]" />
      <h1 className="text-ink text-xl font-semibold">Sign in</h1>

      <form onSubmit={handleMagicLink} className="mt-5 space-y-4">
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="coach@school.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Button type="submit" className="w-full" disabled={status === "sending"}>
          {status === "sending" ? "Sending..." : "Send magic link"}
        </Button>
      </form>

      <div className="text-muted my-5 flex items-center gap-3 text-xs">
        <span className="bg-border h-px flex-1" />
        or
        <span className="bg-border h-px flex-1" />
      </div>

      <Button
        type="button"
        variant="secondary"
        className="w-full"
        onClick={handleGoogle}
        disabled={status === "google"}
      >
        Continue with Google
      </Button>

      {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
    </Card>
  );
}
