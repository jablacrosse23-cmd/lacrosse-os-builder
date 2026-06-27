/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.*s");

const sheetConfig = {
  kind: "google_sheets" as const,
  spreadsheetId: "1AbCdEf",
  range: "Schedule!A2:H",
  timezone: "America/New_York",
};

async function setup() {
  const t = convexTest(schema, modules);
  const coachId = await t.run(async (ctx) =>
    ctx.db.insert("users", { email: "coach@example.com" }),
  );
  const coach = t.withIdentity({ subject: `${coachId}|session` });
  const teamId = await coach.mutation(api.teams.create, {
    name: "Loyola HS",
    sourceConfig: sheetConfig,
  });
  return { t, coach, coachId, teamId };
}

describe("contacts", () => {
  test("add normalizes email and defaults channels", async () => {
    const { coach, teamId } = await setup();
    await coach.mutation(api.contacts.add, {
      teamId,
      name: "  Jordan Rivera ",
      role: "parent",
      email: " JORDAN@example.com ",
      phone: null,
    });

    const contacts = await coach.query(api.contacts.listByTeam, { teamId });
    expect(contacts).toHaveLength(1);
    expect(contacts[0].name).toBe("Jordan Rivera");
    expect(contacts[0].email).toBe("jordan@example.com"); // trimmed + lowercased
    expect(contacts[0].emailEnabled).toBe(true);
    expect(contacts[0].smsEnabled).toBe(false);
  });

  test("a contact with no email is not email-enabled", async () => {
    const { coach, teamId } = await setup();
    await coach.mutation(api.contacts.add, {
      teamId,
      name: "Sam",
      role: "player",
      email: null,
      phone: null,
    });
    const contacts = await coach.query(api.contacts.listByTeam, { teamId });
    expect(contacts[0].email).toBeNull();
    expect(contacts[0].emailEnabled).toBe(false);
  });

  test("add rejects an invalid email", async () => {
    const { coach, teamId } = await setup();
    await expect(
      coach.mutation(api.contacts.add, {
        teamId,
        name: "Bad",
        role: "player",
        email: "not-an-email",
        phone: null,
      }),
    ).rejects.toThrow();
  });

  test("update edits fields and remove deletes", async () => {
    const { coach, teamId } = await setup();
    const contactId = await coach.mutation(api.contacts.add, {
      teamId,
      name: "Sam",
      role: "player",
      email: null,
      phone: null,
    });

    await coach.mutation(api.contacts.update, {
      contactId,
      name: "Sam Lee",
      role: "staff",
      email: "sam@example.com",
      phone: "555-0100",
      emailEnabled: true,
      smsEnabled: false,
    });
    const afterUpdate = await coach.query(api.contacts.listByTeam, { teamId });
    expect(afterUpdate[0].name).toBe("Sam Lee");
    expect(afterUpdate[0].role).toBe("staff");
    expect(afterUpdate[0].email).toBe("sam@example.com");

    await coach.mutation(api.contacts.remove, { contactId });
    expect(await coach.query(api.contacts.listByTeam, { teamId })).toHaveLength(0);
  });

  test("another user cannot read or add contacts", async () => {
    const { t, teamId } = await setup();
    const intruderId = await t.run(async (ctx) =>
      ctx.db.insert("users", { email: "intruder@example.com" }),
    );
    const intruder = t.withIdentity({ subject: `${intruderId}|s` });

    expect(await intruder.query(api.contacts.listByTeam, { teamId })).toHaveLength(0);
    await expect(
      intruder.mutation(api.contacts.add, {
        teamId,
        name: "X",
        role: "player",
        email: null,
        phone: null,
      }),
    ).rejects.toThrow();
  });
});
