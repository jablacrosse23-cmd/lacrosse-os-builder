"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../../convex/_generated/api";
import { ManualTeamForm } from "./ManualTeamForm";
import type { SourceConfig } from "@/core/sourceConfig";

function messageFromError(err: unknown): string {
  if (err instanceof ConvexError && typeof err.data === "string") {
    return err.data;
  }
  return "Could not create the team. Try again.";
}

export function NewTeamFlow() {
  const router = useRouter();
  const createTeam = useMutation(api.teams.create);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(name: string, sourceConfig: SourceConfig) {
    setError(null);
    setSubmitting(true);
    try {
      const teamId = await createTeam({ name, sourceConfig });
      router.push(`/teams/${teamId}`);
    } catch (err) {
      setSubmitting(false);
      setError(messageFromError(err));
    }
  }

  return (
    <div className="space-y-4">
      <ManualTeamForm submitting={submitting} onSubmit={submit} />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
