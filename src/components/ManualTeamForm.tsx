"use client";

import { useState, type FormEvent } from "react";
import { Button, Card, Field, Input } from "@/components/ui";
import type { SourceConfig } from "@/core/sourceConfig";

export function ManualTeamForm({
  submitting,
  onSubmit,
}: {
  submitting: boolean;
  onSubmit: (name: string, config: SourceConfig) => void;
}) {
  const [name, setName] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit(name, { kind: "manual" });
  }

  return (
    <Card className="p-6">
      <h2 className="text-ink text-base font-semibold">Manual updates</h2>
      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <Field label="Team name" htmlFor="name">
          <Input
            id="name"
            required
            placeholder="LALC"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <p className="border-border bg-canvas text-muted rounded-lg border px-3 py-2.5 text-xs">
          No external schedule. You add the roster and send updates to this team yourself from its
          page.
        </p>
        <div className="pt-1">
          <Button type="submit" disabled={submitting}>
            {submitting ? "Creating..." : "Create team"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
