"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Badge, buttonStyles, EmptyState, Table, TBody, TD, TH, THead, TR } from "@/components/ui";
import { SOURCE_LABELS } from "@/core/sourceConfig";

export function TeamsTable() {
  const teams = useQuery(api.teams.list);

  if (teams === undefined) {
    return (
      <div className="border-border bg-surface text-muted rounded-[10px] border px-4 py-12 text-center text-sm">
        Loading teams...
      </div>
    );
  }

  if (teams.length === 0) {
    return (
      <div className="border-border bg-surface rounded-[10px] border">
        <EmptyState
          title="No teams yet"
          description="Connect a team to a schedule source to start tracking its games and practices."
          action={
            <Link href="/teams/new" className={buttonStyles()}>
              New team
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <Table>
      <THead>
        <TR>
          <TH>Team</TH>
          <TH>Source</TH>
          <TH>Last sync</TH>
          <TH>Changes</TH>
          <TH>Alerts</TH>
          <TH>Status</TH>
        </TR>
      </THead>
      <TBody>
        {teams.map((team) => (
          <TR key={team._id} className="hover:bg-canvas/60 transition-colors">
            <TD className="font-medium">
              <Link href={`/teams/${team._id}`} className="hover:text-accent">
                {team.name}
              </Link>
            </TD>
            <TD className="text-muted">{SOURCE_LABELS[team.source]}</TD>
            <TD className="text-muted">{team.source === "manual" ? "Manual" : "Not synced"}</TD>
            <TD className="text-muted">0</TD>
            <TD className="text-muted">0</TD>
            <TD>
              <Badge tone="neutral">
                <span className="bg-muted/60 h-1.5 w-1.5 rounded-full" />
                {team.active ? "Idle" : "Paused"}
              </Badge>
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
