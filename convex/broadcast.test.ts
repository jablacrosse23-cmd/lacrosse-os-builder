/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

// Mock the Resend SDK so no real email is sent. The mock records every call so
// we can assert the privacy rule (one individual send per recipient).
const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendMock };
  },
}));

const modules = import.meta.glob("./**/*.*s");

afterEach(() => {
  sendMock.mockReset();
});

type T = ReturnType<typeof convexTest>;

async function setupTeam(t: T) {
  const coachId = await t.run((ctx) => ctx.db.insert("users", { email: "coach@example.com" }));
  const coach = t.withIdentity({ subject: `${coachId}|s` });
  const teamId = await coach.mutation(api.teams.create, {
    name: "LALC",
    sourceConfig: { kind: "manual" },
  });
  return { coach, coachId, teamId };
}

async function addContact(
  coach: ReturnType<T["withIdentity"]>,
  teamId: Id<"teams">,
  name: string,
  email: string,
) {
  return await coach.mutation(api.contacts.add, {
    teamId,
    name,
    role: "parent",
    email,
    phone: null,
  });
}

describe("broadcast.send", () => {
  test("sends one individual email per recipient (privacy rule)", async () => {
    sendMock.mockResolvedValue({ data: { id: "e" }, error: null });
    const t = convexTest(schema, modules);
    const { coach, teamId } = await setupTeam(t);
    await addContact(coach, teamId, "Parent A", "a@example.com");
    await addContact(coach, teamId, "Parent B", "b@example.com");

    const res = await coach.action(api.broadcast.send, {
      teamId,
      payload: { mode: "quick", subject: "LALC update", message: "Practice cancelled today." },
    });

    expect(res).toEqual({ sent: 2, failed: 0, total: 2 });
    expect(sendMock).toHaveBeenCalledTimes(2);
    // Each send goes to exactly one recipient. Never a shared To/Cc.
    for (const call of sendMock.mock.calls) {
      expect(call[0].to).toHaveLength(1);
      expect(call[0].cc).toBeUndefined();
      expect(call[0].bcc).toBeUndefined();
    }
    const recipients = sendMock.mock.calls.map((c) => c[0].to[0]).sort();
    expect(recipients).toEqual(["a@example.com", "b@example.com"]);

    const changes = await t.run((ctx) => ctx.db.query("changeLog").collect());
    expect(changes).toHaveLength(1);
    expect(changes[0].kind).toBe("broadcast");
    expect(changes[0].dispatched).toBe(true);

    const alerts = await t.run((ctx) => ctx.db.query("sentAlerts").collect());
    expect(alerts).toHaveLength(2);
    expect(alerts.every((a) => a.status === "sent" && a.channel === "email")).toBe(true);
  });

  test("skips contacts with email disabled", async () => {
    sendMock.mockResolvedValue({ data: { id: "e" }, error: null });
    const t = convexTest(schema, modules);
    const { coach, teamId } = await setupTeam(t);
    await addContact(coach, teamId, "A", "a@example.com");
    const bId = await addContact(coach, teamId, "B", "b@example.com");
    await coach.mutation(api.contacts.update, {
      contactId: bId,
      name: "B",
      role: "parent",
      email: "b@example.com",
      phone: null,
      emailEnabled: false,
      smsEnabled: false,
    });

    const res = await coach.action(api.broadcast.send, {
      teamId,
      payload: { mode: "quick", subject: "x", message: "hi" },
    });

    expect(res.sent).toBe(1);
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(sendMock.mock.calls[0][0].to).toEqual(["a@example.com"]);
  });

  test("tournament broadcast attaches a calendar invite", async () => {
    sendMock.mockResolvedValue({ data: { id: "e" }, error: null });
    const t = convexTest(schema, modules);
    const { coach, teamId } = await setupTeam(t);
    await addContact(coach, teamId, "A", "a@example.com");

    await coach.action(api.broadcast.send, {
      teamId,
      payload: {
        mode: "tournament",
        subject: "LALC Classic",
        tournament: {
          eventName: "LALC Classic",
          datesText: "March 15",
          locationName: "Riverside",
          address: "100 Riverside Dr",
          link: "",
          days: [
            {
              label: "Saturday",
              date: "2026-03-15",
              note: "",
              games: [{ time: "9:00 AM", opponent: "Hawks", field: "3" }],
            },
          ],
        },
      },
    });

    const call = sendMock.mock.calls[0][0];
    expect(call.attachments).toBeDefined();
    expect(call.attachments[0].filename).toBe("schedule.ics");
    expect(typeof call.attachments[0].content).toBe("string");
    expect(call.replyTo).toBe("coach@example.com");
  });

  test("records failed sends", async () => {
    sendMock.mockResolvedValue({ data: null, error: { message: "rejected" } });
    const t = convexTest(schema, modules);
    const { coach, teamId } = await setupTeam(t);
    await addContact(coach, teamId, "A", "a@example.com");

    const res = await coach.action(api.broadcast.send, {
      teamId,
      payload: { mode: "quick", subject: "x", message: "hi" },
    });

    expect(res).toEqual({ sent: 0, failed: 1, total: 1 });
    const alerts = await t.run((ctx) => ctx.db.query("sentAlerts").collect());
    expect(alerts[0].status).toBe("failed");
    expect(alerts[0].error).toBeTruthy();
  });

  test("throws when no contact has email enabled", async () => {
    const t = convexTest(schema, modules);
    const { coach, teamId } = await setupTeam(t);
    await expect(
      coach.action(api.broadcast.send, {
        teamId,
        payload: { mode: "quick", subject: "x", message: "hi" },
      }),
    ).rejects.toThrow();
    expect(sendMock).not.toHaveBeenCalled();
  });

  test("a non-owner cannot broadcast", async () => {
    sendMock.mockResolvedValue({ data: { id: "e" }, error: null });
    const t = convexTest(schema, modules);
    const { coach, teamId } = await setupTeam(t);
    await addContact(coach, teamId, "A", "a@example.com");
    const intruderId = await t.run((ctx) => ctx.db.insert("users", { email: "x@example.com" }));
    const intruder = t.withIdentity({ subject: `${intruderId}|s` });

    await expect(
      intruder.action(api.broadcast.send, {
        teamId,
        payload: { mode: "quick", subject: "x", message: "hi" },
      }),
    ).rejects.toThrow();
    expect(sendMock).not.toHaveBeenCalled();
  });
});

describe("unsubscribe", () => {
  test("flips emailEnabled by token", async () => {
    const t = convexTest(schema, modules);
    const { coach, teamId } = await setupTeam(t);
    const contactId = await addContact(coach, teamId, "A", "a@example.com");
    const before = await t.run((ctx) => ctx.db.get(contactId));
    const token = before?.unsubscribeToken;
    expect(token).toBeTruthy();

    const ok = await t.mutation(internal.broadcast.unsubscribeByToken, {
      token: token as string,
    });
    expect(ok).toBe(true);

    const after = await t.run((ctx) => ctx.db.get(contactId));
    expect(after?.emailEnabled).toBe(false);
  });
});
