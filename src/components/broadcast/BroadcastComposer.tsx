"use client";

import { useEffect, useMemo, useState } from "react";
import { useAction, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Button, Card } from "@/components/ui";
import { cn } from "@/lib/cn";
import { quickBody } from "@/core/broadcast/email";
import { resolveBroadcastSettings } from "@/core/broadcast/settings";
import {
  renderTournamentBody,
  tournamentHasCalendar,
  type TournamentData,
} from "@/core/broadcast/tournament";
import { QuickCompose } from "./QuickCompose";
import { TournamentCompose, newTournament } from "./TournamentCompose";
import { EmailPreview } from "./EmailPreview";

type Mode = "quick" | "tournament";

function messageFromError(err: unknown): string {
  if (err instanceof ConvexError && typeof err.data === "string") return err.data;
  return "Could not send the update. Try again.";
}

export function BroadcastComposer({ teamId }: { teamId: string }) {
  const id = teamId as Id<"teams">;
  const team = useQuery(api.teams.get, { teamId: id });
  const contacts = useQuery(api.contacts.listByTeam, { teamId: id });
  const send = useAction(api.broadcast.send);

  const [mode, setMode] = useState<Mode>("quick");
  const [subject, setSubject] = useState("");
  const [subjectTouched, setSubjectTouched] = useState(false);
  const [message, setMessage] = useState("");
  const [tournament, setTournament] = useState<TournamentData>(newTournament);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ sent: number; failed: number; total: number } | null>(
    null,
  );

  const teamName = team?.name ?? "";
  const settings = useMemo(
    () => resolveBroadcastSettings(team?.broadcast ?? null, teamName || "Team"),
    [team?.broadcast, teamName],
  );

  // Auto-fill the subject until the coach edits it.
  useEffect(() => {
    if (subjectTouched || !team) return;
    const suggested =
      mode === "tournament" && tournament.eventName.trim()
        ? tournament.eventName.trim()
        : `${team.name} update`;
    setSubject(suggested);
  }, [team, mode, tournament.eventName, subjectTouched]);

  const recipientCount = useMemo(
    () => (contacts ?? []).filter((c) => c.emailEnabled && c.email).length,
    [contacts],
  );

  const body = useMemo(
    () => (mode === "quick" ? quickBody(message) : renderTournamentBody(tournament)),
    [mode, message, tournament],
  );
  const hasCalendar = mode === "tournament" && tournamentHasCalendar(tournament);

  if (team === undefined) {
    return <p className="text-muted text-sm">Loading...</p>;
  }
  if (team === null) {
    return (
      <Card className="p-8 text-center">
        <p className="text-ink text-sm font-medium">Team not found</p>
      </Card>
    );
  }

  async function handleSend() {
    setError(null);
    if (!subject.trim()) {
      setError("Add a subject.");
      return;
    }
    if (mode === "quick" && !message.trim()) {
      setError("Write a message.");
      return;
    }
    if (recipientCount === 0) {
      setError("This team has no contacts with email enabled.");
      return;
    }
    setBusy(true);
    try {
      const payload =
        mode === "quick"
          ? { mode: "quick" as const, subject: subject.trim(), message }
          : { mode: "tournament" as const, subject: subject.trim(), tournament };
      const res = await send({ teamId: id, payload });
      setResult(res);
    } catch (err) {
      setError(messageFromError(err));
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setResult(null);
    setMessage("");
    setTournament(newTournament());
    setSubjectTouched(false);
  }

  if (result) {
    return (
      <Card className="p-6">
        <h2 className="text-ink text-sm font-semibold">Update sent</h2>
        <p className="text-muted mt-2 text-sm">
          Sent to {result.sent} of {result.total} {result.total === 1 ? "contact" : "contacts"},
          each as a separate email.
          {result.failed > 0 ? ` ${result.failed} failed.` : ""}
        </p>
        <div className="mt-4">
          <Button onClick={reset}>Send another update</Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-border bg-surface inline-flex rounded-lg border p-1">
        {(["quick", "tournament"] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              mode === m ? "bg-accent text-accent-fg" : "text-muted hover:text-ink",
            )}
          >
            {m === "quick" ? "Quick update" : "Tournament schedule"}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <label htmlFor="subject" className="text-ink block text-sm font-medium">
              Subject
            </label>
            <input
              id="subject"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setSubjectTouched(true);
              }}
              className="border-border bg-surface text-ink focus-visible:border-accent focus-visible:ring-accent/30 mt-1.5 h-10 w-full rounded-lg border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
            />
          </div>
          {mode === "quick" ? (
            <QuickCompose
              templates={settings.quickTemplates}
              message={message}
              onMessageChange={setMessage}
            />
          ) : (
            <TournamentCompose data={tournament} onChange={setTournament} />
          )}
        </div>

        <div className="space-y-3">
          <p className="text-muted text-xs font-medium tracking-wide">PREVIEW</p>
          <EmailPreview
            settings={settings}
            subject={subject}
            body={body}
            hasCalendar={hasCalendar}
          />
        </div>
      </div>

      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted text-sm">
          Sends individually to {recipientCount} {recipientCount === 1 ? "contact" : "contacts"}{" "}
          with email on. Recipients never see each other; replies come to you.
        </p>
        <div className="flex items-center gap-3">
          {error ? <span className="text-sm text-red-600">{error}</span> : null}
          <Button onClick={handleSend} disabled={busy || recipientCount === 0}>
            {busy ? "Sending..." : "Send update"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
