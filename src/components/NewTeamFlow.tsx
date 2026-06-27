"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../../convex/_generated/api";
import { SourcePicker } from "./SourcePicker";
import { GoogleSheetsForm } from "./GoogleSheetsForm";
import { SportsEngineForm } from "./SportsEngineForm";
import type { SourceConfig, SourceKind } from "@/core/sourceConfig";

function messageFromError(err: unknown): string {
  if (err instanceof ConvexError && typeof err.data === "string") {
    return err.data;
  }
  return "Could not connect the team. Try again.";
}

export function NewTeamFlow() {
  const router = useRouter();
  const createTeam = useMutation(api.teams.create);
  const [kind, setKind] = useState<SourceKind | null>(null);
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

  if (!kind) {
    return <SourcePicker onSelect={setKind} />;
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => {
          setKind(null);
          setError(null);
        }}
        className="text-muted hover:text-ink text-sm font-medium transition-colors"
      >
        Choose a different source
      </button>
      {kind === "google_sheets" ? (
        <GoogleSheetsForm submitting={submitting} onSubmit={submit} />
      ) : (
        <SportsEngineForm submitting={submitting} onSubmit={submit} />
      )}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
