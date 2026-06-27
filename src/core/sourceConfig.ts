import { v, type Infer } from "convex/values";

/**
 * Per-source connection config, modeled as a discriminated union on `kind`.
 * This is the single source of truth: `convex/schema.ts` uses this validator
 * for the `teams.sourceConfig` column, and the frontend forms import the
 * derived TypeScript types. No `any` anywhere.
 */
export const sourceConfigValidator = v.union(
  v.object({
    kind: v.literal("google_sheets"),
    /** The long id in the sheet URL between /d/ and /edit. */
    spreadsheetId: v.string(),
    /** Tab name + A1 range to read, e.g. "Schedule!A2:H". */
    range: v.string(),
    /** IANA tz used to read sheet times that carry no zone. */
    timezone: v.string(),
  }),
  v.object({
    // No external sync. The team holds only a name and its roster; updates are
    // broadcast manually from the team page. (The SportsEngine connector was
    // shelved; see docs/plan-revision.md.)
    kind: v.literal("manual"),
  }),
);

export type SourceConfig = Infer<typeof sourceConfigValidator>;
export type GoogleSheetsConfig = Extract<SourceConfig, { kind: "google_sheets" }>;
export type ManualConfig = Extract<SourceConfig, { kind: "manual" }>;

export type SourceKind = SourceConfig["kind"];

export const SOURCE_LABELS: Record<SourceKind, string> = {
  google_sheets: "Google Sheets",
  manual: "Manual updates",
};
