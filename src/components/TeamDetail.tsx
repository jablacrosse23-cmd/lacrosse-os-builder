"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Badge, buttonStyles, Card } from "@/components/ui";
import { SOURCE_LABELS, type SourceConfig } from "@/core/sourceConfig";

function configRows(config: SourceConfig): Array<[string, string]> {
  if (config.kind === "google_sheets") {
    return [
      ["Spreadsheet ID", config.spreadsheetId],
      ["Range", config.range],
      ["Time zone", config.timezone],
    ];
  }
  return [];
}

export function TeamDetail({ teamId }: { teamId: string }) {
  const id = teamId as Id<"teams">;
  const team = useQuery(api.teams.get, { teamId: id });
  const contacts = useQuery(api.contacts.listByTeam, { teamId: id });

  if (team === undefined) {
    return <p className="text-muted text-sm">Loading team...</p>;
  }

  if (team === null) {
    return (
      <Card className="p-8 text-center">
        <p className="text-ink text-sm font-medium">Team not found</p>
        <p className="text-muted mt-1 text-sm">
          It may have been removed, or you do not have access.
        </p>
        <Link href="/dashboard" className={`${buttonStyles({ variant: "secondary" })} mt-4`}>
          Back to dashboard
        </Link>
      </Card>
    );
  }

  const contactCount = contacts?.length ?? 0;
  const isManual = team.source === "manual";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-ink text-xl font-semibold">{team.name}</h1>
          <Badge tone="accent">{SOURCE_LABELS[team.source]}</Badge>
        </div>
        <Link
          href={`/teams/${team._id}/contacts`}
          className={buttonStyles({ variant: "secondary", size: "sm" })}
        >
          Manage contacts
        </Link>
      </div>

      {isManual ? (
        <Card className="p-6">
          <h2 className="text-ink text-sm font-semibold">Updates</h2>
          <p className="text-muted mt-1 text-sm">
            Send an update to this team. Each person gets their own email.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={`/teams/${team._id}/send`} className={buttonStyles({ size: "sm" })}>
              Send update
            </Link>
            <Link
              href={`/teams/${team._id}/settings`}
              className={buttonStyles({ variant: "secondary", size: "sm" })}
            >
              Message settings
            </Link>
          </div>
        </Card>
      ) : (
        <Card className="p-6">
          <h2 className="text-ink text-sm font-semibold">Connected source</h2>
          <dl className="mt-4 space-y-3">
            {configRows(team.sourceConfig).map(([label, value]) => (
              <div key={label} className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
                <dt className="text-muted w-40 shrink-0 text-sm">{label}</dt>
                <dd className="text-ink text-sm break-all">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}

      <Card className="flex items-center justify-between p-6">
        <div>
          <h2 className="text-ink text-sm font-semibold">Contacts</h2>
          <p className="text-muted mt-1 text-sm">
            {contactCount === 0
              ? "No recipients yet."
              : `${contactCount} ${contactCount === 1 ? "recipient" : "recipients"}.`}
          </p>
        </div>
        <Link
          href={`/teams/${team._id}/contacts`}
          className="text-accent hover:text-accent-hover text-sm font-medium transition-colors"
        >
          Manage
        </Link>
      </Card>

      {isManual ? null : (
        <Card className="p-6">
          <h2 className="text-ink text-sm font-semibold">Schedule</h2>
          <p className="text-muted mt-2 text-sm">
            No schedule yet. Automatic syncing from the connected source begins in Phase 2.
          </p>
        </Card>
      )}
    </div>
  );
}
