import { getAuthUserId } from "@convex-dev/auth/server";
import { query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

const LIMIT = 8;

interface ChangeRow {
  id: Id<"changeLog">;
  teamName: string;
  kind: string;
  subject: string | null;
  preview: string | null;
  detectedAt: number;
}

interface AlertRow {
  id: Id<"changeLog">;
  teamName: string;
  subject: string;
  sentCount: number;
  failedCount: number;
  sentAt: number;
}

/** Recent changes across the signed-in coach's teams (broadcasts for now). */
export const recentChanges = query({
  args: {},
  handler: async (ctx): Promise<ChangeRow[]> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const teams = await ctx.db
      .query("teams")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .collect();

    const rows: ChangeRow[] = [];
    for (const team of teams) {
      const changes = await ctx.db
        .query("changeLog")
        .withIndex("by_team", (q) => q.eq("teamId", team._id))
        .order("desc")
        .take(LIMIT);
      for (const change of changes) {
        rows.push({
          id: change._id,
          teamName: team.name,
          kind: change.kind,
          subject: change.subject ?? null,
          preview: change.preview ?? null,
          detectedAt: change.detectedAt,
        });
      }
    }
    rows.sort((a, b) => b.detectedAt - a.detectedAt);
    return rows.slice(0, LIMIT);
  },
});

/** Recent broadcasts with their per-recipient send counts. */
export const recentAlerts = query({
  args: {},
  handler: async (ctx): Promise<AlertRow[]> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const teams = await ctx.db
      .query("teams")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .collect();

    const rows: AlertRow[] = [];
    for (const team of teams) {
      const changes = await ctx.db
        .query("changeLog")
        .withIndex("by_team", (q) => q.eq("teamId", team._id))
        .order("desc")
        .take(LIMIT);
      for (const change of changes) {
        const alerts = await ctx.db
          .query("sentAlerts")
          .withIndex("by_change", (q) => q.eq("changeLogId", change._id))
          .collect();
        if (alerts.length === 0) continue;
        rows.push({
          id: change._id,
          teamName: team.name,
          subject: change.subject ?? "Update",
          sentCount: alerts.filter((a) => a.status === "sent").length,
          failedCount: alerts.filter((a) => a.status === "failed").length,
          sentAt: Math.max(...alerts.map((a) => a.sentAt)),
        });
      }
    }
    rows.sort((a, b) => b.sentAt - a.sentAt);
    return rows.slice(0, LIMIT);
  },
});
