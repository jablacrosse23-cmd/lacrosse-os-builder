import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";
import { sourceConfigValidator } from "../src/core/sourceConfig";

/**
 * Phase 1 schema: users (from Convex Auth), teams, contacts.
 *
 * `authTables` supplies `users` plus the session/account/verification tables
 * that Convex Auth manages — leave those alone. The events / changeLog /
 * sentAlerts / syncRuns tables arrive in later phases; they are purely
 * additive and touch none of these three.
 */
export default defineSchema({
  ...authTables,

  teams: defineTable({
    name: v.string(),
    source: v.union(v.literal("google_sheets"), v.literal("sportsengine")),
    // Typed per-source config (discriminated union), not `any`.
    sourceConfig: sourceConfigValidator,
    ownerId: v.id("users"),
    active: v.boolean(),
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
  }).index("by_team", ["teamId"]),
});
