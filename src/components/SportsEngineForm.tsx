"use client";

import { useState, type FormEvent } from "react";
import { Button, Card, Field, Input } from "@/components/ui";
import type { SourceConfig } from "@/core/sourceConfig";

export function SportsEngineForm({
  submitting,
  onSubmit,
}: {
  submitting: boolean;
  onSubmit: (name: string, config: SourceConfig) => void;
}) {
  const [name, setName] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [teamId, setTeamId] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit(name, {
      kind: "sportsengine",
      organizationId: organizationId.trim(),
      teamId: teamId.trim(),
    });
  }

  return (
    <Card className="p-6">
      <h2 className="text-ink text-base font-semibold">Connect SportsEngine</h2>
      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <Field label="Team name" htmlFor="name">
          <Input
            id="name"
            required
            placeholder="LALC 2028"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="Organization ID" htmlFor="organizationId">
          <Input
            id="organizationId"
            required
            placeholder="org_..."
            value={organizationId}
            onChange={(e) => setOrganizationId(e.target.value)}
          />
        </Field>
        <Field label="Team ID" htmlFor="teamId">
          <Input
            id="teamId"
            required
            placeholder="team_..."
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
          />
        </Field>
        <p className="border-border bg-canvas text-muted rounded-lg border px-3 py-2.5 text-xs">
          Schedule sync starts once the org API credential is added to the server config. You can
          connect the team now and verify access later.
        </p>
        <div className="pt-1">
          <Button type="submit" disabled={submitting}>
            {submitting ? "Connecting..." : "Connect team"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
