/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.*s");

const sheetConfig = {
  kind: "google_sheets" as const,
  spreadsheetId: "1AbCdEf",
  range: "Schedule!A2:H",
  timezone: "America/New_York",
};

type T = ReturnType<typeof convexTest>;

async function createUser(t: T, email: string): Promise<Id<"users">> {
  return await t.run(async (ctx) => ctx.db.insert("users", { email }));
}

function asUser(t: T, userId: Id<"users">) {
  return t.withIdentity({ subject: `${userId}|session_${userId}` });
}

describe("teams", () => {
  test("create writes an owner-scoped team and list returns it", async () => {
    const t = convexTest(schema, modules);
    const coachId = await createUser(t, "coach@example.com");
    const coach = asUser(t, coachId);

    const teamId = await coach.mutation(api.teams.create, {
      name: "  Loyola HS  ",
      sourceConfig: sheetConfig,
    });

    const teams = await coach.query(api.teams.list, {});
    expect(teams).toHaveLength(1);
    expect(teams[0]._id).toEqual(teamId);
    expect(teams[0].name).toBe("Loyola HS"); // trimmed
    expect(teams[0].source).toBe("google_sheets");
    expect(teams[0].active).toBe(true);
  });

  test("a team is invisible to a different user", async () => {
    const t = convexTest(schema, modules);
    const coachId = await createUser(t, "coach@example.com");
    const otherId = await createUser(t, "other@example.com");
    const coach = asUser(t, coachId);
    const other = asUser(t, otherId);

    const teamId = await coach.mutation(api.teams.create, {
      name: "Loyola HS",
      sourceConfig: sheetConfig,
    });

    expect(await other.query(api.teams.list, {})).toHaveLength(0);
    expect(await other.query(api.teams.get, { teamId })).toBeNull();
    await expect(other.mutation(api.teams.setActive, { teamId, active: false })).rejects.toThrow();
  });

  test("create requires sign-in", async () => {
    const t = convexTest(schema, modules);
    await expect(
      t.mutation(api.teams.create, { name: "X", sourceConfig: sheetConfig }),
    ).rejects.toThrow();
  });

  test("create rejects a blank name", async () => {
    const t = convexTest(schema, modules);
    const coachId = await createUser(t, "coach@example.com");
    const coach = asUser(t, coachId);
    await expect(
      coach.mutation(api.teams.create, { name: "   ", sourceConfig: sheetConfig }),
    ).rejects.toThrow();
  });

  test("create writes a manual team with no source config", async () => {
    const t = convexTest(schema, modules);
    const coachId = await createUser(t, "coach@example.com");
    const coach = asUser(t, coachId);

    await coach.mutation(api.teams.create, {
      name: "LALC",
      sourceConfig: { kind: "manual" },
    });

    const teams = await coach.query(api.teams.list, {});
    expect(teams).toHaveLength(1);
    expect(teams[0].name).toBe("LALC");
    expect(teams[0].source).toBe("manual");
    expect(teams[0].sourceConfig).toEqual({ kind: "manual" });
  });

  test("setActive toggles the team for its owner", async () => {
    const t = convexTest(schema, modules);
    const coachId = await createUser(t, "coach@example.com");
    const coach = asUser(t, coachId);
    const teamId = await coach.mutation(api.teams.create, {
      name: "Loyola HS",
      sourceConfig: sheetConfig,
    });

    await coach.mutation(api.teams.setActive, { teamId, active: false });
    const team = await coach.query(api.teams.get, { teamId });
    expect(team?.active).toBe(false);
  });
});
