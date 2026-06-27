import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { Resend } from "resend";
import { action, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { resolveBroadcastSettings } from "../src/core/broadcast/settings";
import { quickBody, renderBroadcastEmail } from "../src/core/broadcast/email";
import { renderTournamentBody, tournamentValidator } from "../src/core/broadcast/tournament";
import { buildTournamentIcs } from "../src/core/broadcast/ics";

const FROM = process.env.AUTH_EMAIL_FROM ?? "Lacrosse Sync <onboarding@resend.dev>";

function toBase64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

// ---- internal helpers -----------------------------------------------------

export const ownedTeam = internalQuery({
  args: { teamId: v.id("teams"), userId: v.id("users") },
  handler: async (ctx, { teamId, userId }) => {
    const team = await ctx.db.get(teamId);
    if (!team || team.ownerId !== userId) return null;
    return team;
  },
});

export const ownerEmail = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get(userId);
    return user?.email ?? null;
  },
});

export const recipients = internalQuery({
  args: { teamId: v.id("teams") },
  handler: async (ctx, { teamId }) => {
    const contacts = await ctx.db
      .query("contacts")
      .withIndex("by_team", (q) => q.eq("teamId", teamId))
      .collect();
    return contacts
      .filter((c) => c.emailEnabled && c.email !== null)
      .map((c) => ({
        id: c._id,
        email: c.email as string,
        token: c.unsubscribeToken ?? null,
      }));
  },
});

export const createChange = internalMutation({
  args: { teamId: v.id("teams"), subject: v.string(), preview: v.string() },
  handler: async (ctx, { teamId, subject, preview }) => {
    return await ctx.db.insert("changeLog", {
      teamId,
      source: "manual",
      eventSourceId: `manual:${Date.now()}`,
      kind: "broadcast",
      fields: [],
      detectedAt: Date.now(),
      dispatched: false,
      subject,
      preview,
    });
  },
});

export const setToken = internalMutation({
  args: { contactId: v.id("contacts"), token: v.string() },
  handler: async (ctx, { contactId, token }) => {
    const contact = await ctx.db.get(contactId);
    if (contact && !contact.unsubscribeToken) {
      await ctx.db.patch(contactId, { unsubscribeToken: token });
    }
  },
});

export const recordSentAlert = internalMutation({
  args: {
    teamId: v.id("teams"),
    contactId: v.id("contacts"),
    changeLogId: v.id("changeLog"),
    status: v.union(v.literal("sent"), v.literal("failed")),
    error: v.union(v.string(), v.null()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("sentAlerts", {
      teamId: args.teamId,
      contactId: args.contactId,
      channel: "email",
      changeLogId: args.changeLogId,
      sentAt: Date.now(),
      status: args.status,
      error: args.error,
    });
  },
});

export const markDispatched = internalMutation({
  args: { changeLogId: v.id("changeLog") },
  handler: async (ctx, { changeLogId }) => {
    await ctx.db.patch(changeLogId, { dispatched: true });
  },
});

export const unsubscribeByToken = internalMutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const contact = await ctx.db
      .query("contacts")
      .withIndex("by_unsubscribe_token", (q) => q.eq("unsubscribeToken", token))
      .unique();
    if (!contact) return false;
    if (contact.emailEnabled) {
      await ctx.db.patch(contact._id, { emailEnabled: false });
    }
    return true;
  },
});

// ---- the broadcast action -------------------------------------------------

const payloadValidator = v.union(
  v.object({
    mode: v.literal("quick"),
    subject: v.string(),
    message: v.string(),
  }),
  v.object({
    mode: v.literal("tournament"),
    subject: v.string(),
    tournament: tournamentValidator,
  }),
);

/**
 * Send a manual broadcast to a team's contacts. One individual email per
 * recipient (hard privacy rule: never a shared To/Cc). Respects emailEnabled,
 * attaches an ICS for tournaments with dates/times, and logs a changeLog row
 * plus one sentAlerts row per recipient.
 */
export const send = action({
  args: { teamId: v.id("teams"), payload: payloadValidator },
  handler: async (
    ctx,
    { teamId, payload },
  ): Promise<{ sent: number; failed: number; total: number }> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("You must be signed in.");

    const team = await ctx.runQuery(internal.broadcast.ownedTeam, { teamId, userId });
    if (!team) throw new ConvexError("Team not found.");

    const subject = payload.subject.trim();
    if (!subject) throw new ConvexError("A subject is required.");

    let body: { html: string; text: string };
    let preview: string;
    let ics: string | null = null;
    if (payload.mode === "quick") {
      if (!payload.message.trim()) throw new ConvexError("The message is empty.");
      body = quickBody(payload.message);
      preview = payload.message.trim().slice(0, 140);
    } else {
      body = renderTournamentBody(payload.tournament);
      ics = buildTournamentIcs(payload.tournament);
      preview = payload.tournament.eventName.trim() || subject;
    }

    const settings = resolveBroadcastSettings(team.broadcast ?? null, team.name);
    const replyTo = await ctx.runQuery(internal.broadcast.ownerEmail, { userId });
    const people = await ctx.runQuery(internal.broadcast.recipients, { teamId });
    if (people.length === 0) {
      throw new ConvexError("This team has no contacts with email enabled.");
    }

    const changeLogId = await ctx.runMutation(internal.broadcast.createChange, {
      teamId,
      subject,
      preview,
    });

    const resend = new Resend(process.env.AUTH_RESEND_KEY);
    const siteBase = process.env.CONVEX_SITE_URL ?? "";
    const attachments = ics
      ? [{ filename: "schedule.ics", content: toBase64(ics), contentType: "text/calendar" }]
      : undefined;

    let sent = 0;
    let failed = 0;
    for (const person of people) {
      let token = person.token;
      if (!token) {
        token = crypto.randomUUID();
        await ctx.runMutation(internal.broadcast.setToken, {
          contactId: person.id,
          token,
        });
      }
      const unsubscribeUrl = `${siteBase}/unsubscribe?token=${token}`;
      const email = renderBroadcastEmail({
        settings,
        subject,
        body,
        unsubscribeUrl,
        hasCalendar: ics !== null,
      });
      try {
        // PRIVACY: one send per recipient. Never a shared To/Cc.
        const { error } = await resend.emails.send({
          from: FROM,
          to: [person.email],
          ...(replyTo ? { replyTo } : {}),
          subject: email.subject,
          html: email.html,
          text: email.text,
          ...(attachments ? { attachments } : {}),
        });
        if (error) throw new Error(JSON.stringify(error));
        await ctx.runMutation(internal.broadcast.recordSentAlert, {
          teamId,
          contactId: person.id,
          changeLogId,
          status: "sent",
          error: null,
        });
        sent++;
      } catch (err) {
        await ctx.runMutation(internal.broadcast.recordSentAlert, {
          teamId,
          contactId: person.id,
          changeLogId,
          status: "failed",
          error: String(err).slice(0, 500),
        });
        failed++;
      }
    }

    await ctx.runMutation(internal.broadcast.markDispatched, { changeLogId });
    return { sent, failed, total: people.length };
  },
});
