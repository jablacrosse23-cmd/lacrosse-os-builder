"use client";

import { Card } from "@/components/ui";
import type { SourceKind } from "@/core/sourceConfig";

function SourceCard({
  title,
  description,
  availability,
  onSelect,
}: {
  title: string;
  description: string;
  availability: string;
  onSelect: () => void;
}) {
  return (
    <Card className="flex flex-col p-5">
      <h3 className="text-ink text-sm font-semibold">{title}</h3>
      <p className="text-muted mt-1 flex-1 text-sm">{description}</p>
      <p className="text-muted mt-3 text-xs">{availability}</p>
      <button
        type="button"
        onClick={onSelect}
        className="text-accent hover:text-accent-hover mt-4 self-start text-sm font-medium transition-colors"
      >
        Select
      </button>
    </Card>
  );
}

export function SourcePicker({ onSelect }: { onSelect: (kind: SourceKind) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SourceCard
        title="Google Sheets"
        description="Read a schedule from a shared Google Sheet."
        availability="Available now"
        onSelect={() => onSelect("google_sheets")}
      />
      <SourceCard
        title="SportsEngine"
        description="Pull from TourneyMachine via the SportsEngine API."
        availability="Needs org API access"
        onSelect={() => onSelect("sportsengine")}
      />
    </div>
  );
}
