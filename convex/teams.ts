import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { sourceConfigValidator } from "../src/core/sourceConfig";
import { broadcastSettingsValidator } from "../src/core/broadcast/settings";

async function requireUserId(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new ConvexError("You must be signed in.");
  }
  return userId;
}

/** Teams owned by the signed-in user, newest first. Backs the dashboard. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    return await ctx.db
      .query("teams")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .order("desc")
      .collect();
  },
});

export const get = query({
  args: { teamId: v.id("teams") },
  handler: async (ctx, { teamId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const team = await ctx.db.get(teamId);
    if (!team || team.ownerId !== userId) return null;
    return team;
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    sourceConfig: sourceConfigValidator,
  },
  handler: async (ctx, { name, sourceConfig }) => {
    const userId = await requireUserId(ctx);
    const trimmed = name.trim();
    if (!trimmed) {
      throw new ConvexError("Team name is required.");
    }
    return await ctx.db.insert("teams", {
      name: trimmed,
      source: sourceConfig.kind,
      sourceConfig,
      ownerId: userId,
      active: true,
    });
  },
});

export const setActive = mutation({
  args: { teamId: v.id("teams"), active: v.boolean() },
  handler: async (ctx, { teamId, active }) => {
    const userId = await requireUserId(ctx);
    const team = await ctx.db.get(teamId);
    if (!team || team.ownerId !== userId) {
      throw new ConvexError("Team not found.");
    }
    await ctx.db.patch(teamId, { active });
  },
});

export const updateBroadcastSettings = mutation({
  args: { teamId: v.id("teams"), settings: broadcastSettingsValidator },
  handler: async (ctx, { teamId, settings }) => {
    const userId = await requireUserId(ctx);
    const team = await ctx.db.get(teamId);
    if (!team || team.ownerId !== userId) {
      throw new ConvexError("Team not found.");
    }
    await ctx.db.patch(teamId, { broadcast: settings });
  },
});
