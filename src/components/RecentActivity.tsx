"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Card, EmptyState } from "@/components/ui";

function formatWhen(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function RecentActivity() {
  const changes = useQuery(api.activity.recentChanges);
  const alerts = useQuery(api.activity.recentAlerts);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Card>
        <div className="border-border border-b px-4 py-3">
          <h2 className="text-ink text-sm font-semibold">Recent changes</h2>
        </div>
        {changes && changes.length > 0 ? (
          <ul className="divide-border divide-y">
            {changes.map((c) => (
              <li key={c.id} className="px-4 py-3">
                <p className="text-ink text-sm font-medium">{c.subject ?? c.kind}</p>
                {c.preview ? (
                  <p className="text-muted mt-0.5 line-clamp-1 text-sm">{c.preview}</p>
                ) : null}
                <p className="text-muted mt-1 text-xs">
                  {c.teamName} · {formatWhen(c.detectedAt)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No changes yet" description="Updates you send appear here." />
        )}
      </Card>

      <Card>
        <div className="border-border border-b px-4 py-3">
          <h2 className="text-ink text-sm font-semibold">Recent alerts</h2>
        </div>
        {alerts && alerts.length > 0 ? (
          <ul className="divide-border divide-y">
            {alerts.map((a) => (
              <li key={a.id} className="px-4 py-3">
                <p className="text-ink text-sm font-medium">{a.subject}</p>
                <p className="text-muted mt-1 text-xs">
                  {a.teamName} · sent to {a.sentCount}
                  {a.failedCount > 0 ? `, ${a.failedCount} failed` : ""} · {formatWhen(a.sentAt)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No alerts sent yet" description="Sent emails appear here." />
        )}
      </Card>
    </div>
  );
}
