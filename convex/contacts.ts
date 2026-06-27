import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { blankToNull, isValidEmail, normalizeEmail } from "../src/core/validation";

const roleValidator = v.union(v.literal("player"), v.literal("parent"), v.literal("staff"));

/** Confirms the signed-in user owns the team, or throws. */
async function assertOwnsTeam(ctx: QueryCtx | MutationCtx, teamId: Id<"teams">) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new ConvexError("You must be signed in.");
  }
  const team = await ctx.db.get(teamId);
  if (!team || team.ownerId !== userId) {
    throw new ConvexError("Team not found.");
  }
  return team;
}

export const listByTeam = query({
  args: { teamId: v.id("teams") },
  handler: async (ctx, { teamId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const team = await ctx.db.get(teamId);
    if (!team || team.ownerId !== userId) return [];
    return await ctx.db
      .query("contacts")
      .withIndex("by_team", (q) => q.eq("teamId", teamId))
      .collect();
  },
});

export const add = mutation({
  args: {
    teamId: v.id("teams"),
    name: v.string(),
    role: roleValidator,
    email: v.union(v.string(), v.null()),
    phone: v.optional(v.union(v.string(), v.null())),
  },
  handler: async (ctx, args) => {
    await assertOwnsTeam(ctx, args.teamId);
    const name = args.name.trim();
    if (!name) {
      throw new ConvexError("Contact name is required.");
    }
    const email = normalizeEmail(args.email);
    if (email && !isValidEmail(email)) {
      throw new ConvexError("Enter a valid email address.");
    }
    return await ctx.db.insert("contacts", {
      teamId: args.teamId,
      name,
      role: args.role,
      email,
      phone: blankToNull(args.phone ?? null),
      // A contact with an email is opted in to email by default; SMS is always
      // off by default (Phase 5 channel).
      emailEnabled: email !== null,
      smsEnabled: false,
      // Opaque token for one-click unsubscribe links.
      unsubscribeToken: crypto.randomUUID(),
    });
  },
});

export const update = mutation({
  args: {
    contactId: v.id("contacts"),
    name: v.string(),
    role: roleValidator,
    email: v.union(v.string(), v.null()),
    phone: v.union(v.string(), v.null()),
    emailEnabled: v.boolean(),
    smsEnabled: v.boolean(),
  },
  handler: async (ctx, args) => {
    const contact = await ctx.db.get(args.contactId);
    if (!contact) {
      throw new ConvexError("Contact not found.");
    }
    await assertOwnsTeam(ctx, contact.teamId);
    const name = args.name.trim();
    if (!name) {
      throw new ConvexError("Contact name is required.");
    }
    const email = normalizeEmail(args.email);
    if (email && !isValidEmail(email)) {
      throw new ConvexError("Enter a valid email address.");
    }
    await ctx.db.patch(args.contactId, {
      name,
      role: args.role,
      email,
      phone: blankToNull(args.phone),
      // No email means email can't be enabled.
      emailEnabled: email === null ? false : args.emailEnabled,
      smsEnabled: args.smsEnabled,
    });
  },
});

export const remove = mutation({
  args: { contactId: v.id("contacts") },
  handler: async (ctx, { contactId }) => {
    const contact = await ctx.db.get(contactId);
    if (!contact) return;
    await assertOwnsTeam(ctx, contact.teamId);
    await ctx.db.delete(contactId);
  },
});
