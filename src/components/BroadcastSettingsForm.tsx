"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Button, Card, Field, Input } from "@/components/ui";
import { resolveBroadcastSettings } from "@/core/broadcast/settings";

function messageFromError(err: unknown): string {
  if (err instanceof ConvexError && typeof err.data === "string") return err.data;
  return "Could not save. Try again.";
}

export function BroadcastSettingsForm({ teamId }: { teamId: string }) {
  const id = teamId as Id<"teams">;
  const team = useQuery(api.teams.get, { teamId: id });
  const updateSettings = useMutation(api.teams.updateBroadcastSettings);

  const [loaded, setLoaded] = useState(false);
  const [greeting, setGreeting] = useState("");
  const [closing, setClosing] = useState("");
  const [signature, setSignature] = useState("");
  const [templates, setTemplates] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (loaded || !team) return;
    const s = resolveBroadcastSettings(team.broadcast ?? null, team.name);
    setGreeting(s.greeting);
    setClosing(s.closing);
    setSignature(s.signature);
    setTemplates(s.quickTemplates);
    setLoaded(true);
  }, [team, loaded]);

  if (team === undefined) return <p className="text-muted text-sm">Loading...</p>;
  if (team === null) {
    return (
      <Card className="p-8 text-center">
        <p className="text-ink text-sm font-medium">Team not found</p>
      </Card>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setBusy(true);
    try {
      await updateSettings({
        teamId: id,
        settings: {
          greeting: greeting.trim(),
          closing: closing.trim(),
          signature: signature.trim(),
          quickTemplates: templates.map((t) => t.trim()).filter((t) => t.length > 0),
        },
      });
      setSaved(true);
    } catch (err) {
      setError(messageFromError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="space-y-4 p-6">
        <h2 className="text-ink text-sm font-semibold">Voice</h2>
        <Field label="Greeting" htmlFor="greeting" hint="Opens every email to this team.">
          <Input
            id="greeting"
            value={greeting}
            onChange={(e) => setGreeting(e.target.value)}
            placeholder="Dear LALC Families,"
          />
        </Field>
        <Field label="Closing" htmlFor="closing">
          <Input
            id="closing"
            value={closing}
            onChange={(e) => setClosing(e.target.value)}
            placeholder="Be the Best!"
          />
        </Field>
        <Field label="Signature" htmlFor="signature">
          <Input
            id="signature"
            value={signature}
            onChange={(e) => setSignature(e.target.value)}
            placeholder="- Coach"
          />
        </Field>
      </Card>

      <Card className="space-y-3 p-6">
        <div>
          <h2 className="text-ink text-sm font-semibold">Quick-update templates</h2>
          <p className="text-muted mt-1 text-sm">
            One-tap chips on the compose screen. Use ___ where you fill in a detail.
          </p>
        </div>
        <div className="space-y-2">
          {templates.map((template, i) => (
            <div key={i} className="flex gap-2">
              <Input
                value={template}
                onChange={(e) =>
                  setTemplates(templates.map((t, idx) => (idx === i ? e.target.value : t)))
                }
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setTemplates(templates.filter((_, idx) => idx !== i))}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setTemplates([...templates, ""])}
        >
          Add template
        </Button>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving..." : "Save settings"}
        </Button>
        {saved ? <span className="text-muted text-sm">Saved.</span> : null}
        {error ? <span className="text-sm text-red-600">{error}</span> : null}
      </div>
    </form>
  );
}
