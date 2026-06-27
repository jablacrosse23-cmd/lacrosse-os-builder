import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";
import { sourceConfigValidator } from "../src/core/sourceConfig";
import { broadcastSettingsValidator } from "../src/core/broadcast/settings";

/**
 * Schema: users (from Convex Auth), teams, contacts, plus the broadcast audit
 * tables (changeLog, sentAlerts).
 *
 * `authTables` supplies `users` plus the session/account/verification tables
 * that Convex Auth manages — leave those alone.
 */
export default defineSchema({
  ...authTables,

  teams: defineTable({
    name: v.string(),
    source: v.union(v.literal("google_sheets"), v.literal("manual")),
    // Typed per-source config (discriminated union), not `any`.
    sourceConfig: sourceConfigValidator,
    ownerId: v.id("users"),
    active: v.boolean(),
    // Per-team broadcast voice: greeting, closing, signature, quick templates.
    // Absent until first saved; defaults are applied in code.
    broadcast: v.optional(broadcastSettingsValidator),
  })
    .index("by_owner", ["ownerId"])
    .index("by_active", ["active"]),

  contacts: defineTable({
    teamId: v.id("teams"),
    name: v.string(),
    role: v.union(v.literal("player"), v.literal("parent"), v.literal("staff")),
    email: v.union(v.string(), v.null()),
    phone: v.union(v.string(), v.null()),
    emailEnabled: v.boolean(),
    smsEnabled: v.boolean(),
    // Opaque token for one-click unsubscribe links. Generated on add.
    unsubscribeToken: v.optional(v.string()),
  })
    .index("by_team", ["teamId"])
    .index("by_unsubscribe_token", ["unsubscribeToken"]),

  // One row per change (an automatic sheet change later, or a manual broadcast
  // now). Broadcasts carry the subject and a short preview for the dashboard.
  changeLog: defineTable({
    teamId: v.id("teams"),
    source: v.string(), // "manual" for broadcasts
    eventSourceId: v.string(),
    kind: v.string(), // "broadcast" | "new_event" | "time_changed" | ...
    fields: v.array(v.string()),
    detectedAt: v.number(),
    dispatched: v.boolean(),
    subject: v.optional(v.string()),
    preview: v.optional(v.string()),
  }).index("by_team", ["teamId"]),

  // One row per recipient per channel per change. The audit trail and the
  // dedupe guard against double-sends.
  sentAlerts: defineTable({
    teamId: v.id("teams"),
    contactId: v.id("contacts"),
    channel: v.union(v.literal("email"), v.literal("sms")),
    changeLogId: v.id("changeLog"),
    sentAt: v.number(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    error: v.union(v.string(), v.null()),
  })
    .index("by_team", ["teamId"])
    .index("by_change", ["changeLogId"]),
});
