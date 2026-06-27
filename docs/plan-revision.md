# Plan revision — manual broadcast is v1

Authoritative record for the source model and scope. `docs/phase-1-plan.md` is
the historical Phase 1 plan; `docs/phase-2-broadcast.md` documents the shipped
broadcast tool in detail.

## What v1 is

v1 is a **manual broadcast tool**, and it is **complete and shipped**. The coach
composes an update (quick message or a structured tournament schedule) and sends
it as an individual email to each of a team's contacts. Both teams are manual:

- **LALC** — manual. No SportsEngine / TourneyMachine API access, and getting it
  is uncertain.
- **Loyola** — manual. The Loyola schedule is a wall-calendar Google Sheet the
  coach keeps as a personal reference, not a parseable data source. Loyola is a
  manual broadcast team exactly like LALC.

There is no automatic schedule sync in v1, by choice. The next step is the
coach's: run the live send test, then load the real rosters.

## Source model

The `sourceConfig` discriminated union has two members:

- **`manual`** — `{ kind }` only. No external sync, no polling, no API config.
  The team holds a name, its contact roster, and its broadcast voice. This is
  what both teams use in v1.
- **`google_sheets`** — `{ kind, spreadsheetId, range, timezone }`. Present in
  the code but **inert**: nothing syncs it (see the deferred section). Left in
  place so the deferred sync could attach later without a schema change.

The `sportsengine` member was removed. The source picker offers "Google Sheets"
and "Manual updates"; the SportsEngine config form is deleted.

## Shipped v1 — manual broadcast tool

Built and tested. Full detail in `docs/phase-2-broadcast.md`. Summary:

- Two compose modes: quick update (one-tap editable template chips) and
  tournament schedule (structured form rendering the coach's multi-game layout),
  with a live email preview.
- Per-team voice stored in Convex: greeting, closing, signature, editable quick
  templates.
- Dispatch: **one individual email per recipient — never a shared To/Cc (hard
  rule, asserted in tests)**; respects each contact's `emailEnabled`; `reply_to`
  is the coach; optional `.ics` attachment when a tournament has dates and times;
  one-click unsubscribe; a `changeLog` row plus one `sentAlerts` row per
  recipient, surfaced in the dashboard's recent-activity panels.
- Verification is logic-level (tsc, eslint, 30 tests incl. a mocked-Resend
  dispatch suite, production build). The real proof — an email landing on a
  phone, rendered cleanly, one copy per person — is the local live test the coach
  runs with their own addresses and a Resend key. Not yet run.

## Future — deferred, may never build: Google Sheets automatic sync

A `GoogleSheetsSource` that reads the Loyola sheet on a 15-minute poll, plus a
diff engine that turns sheet changes into the same broadcast dispatch path.

**Status: deferred. May never be built.** Rationale:

- The Loyola sheet is a wall-calendar reference, not a clean data source, so
  parsing it reliably is dubious.
- The manual tool is more reliable precisely because there is nothing to
  misread. Manual sends won't fire a wrong alert from a misparsed row.
- The right signal to build automation is a real pain that shows up after using
  the manual tool live for a while — not the instinct that automation feels
  better. Resist it until live use proves a specific need.

If ever built, sheet changes would flow through the **existing** broadcast
dispatch (recipient resolution, email template, `sentAlerts`, per-contact
preferences) with no change to that layer. The `EventSource`, `NormalizedEvent`,
`ScheduleSource`, and `ChangeRecord` contracts in `src/core/types.ts` exist for
this path.

## Deferred — iOS Shortcut (not built)

An iOS Shortcut that posts to a Convex HTTP webhook so the coach fires a manual
update from the TourneyMachine share sheet without opening the app. **Not
built.** When wanted, it is one authenticated Convex HTTP action (`POST { teamId,
message }`, behind a secret token) that reuses the broadcast path, then the
Shortcut on the phone — no other app-side change.

## Shelved — SportsEngine

Kept only as a documented future option in case API access is ever obtained: a
`SportsEngineSource` implementing the same `ScheduleSource` contract would slot
into the identical dispatch pipeline.

## Naming

The club team is **LALC** (not "LALC 2028"). Sample team names are LALC and
Loyola.

## Build history

- Source model: `manual` added, `sportsengine` removed, `google_sheets` kept;
  `ManualTeamForm` replaces the deleted `SportsEngineForm`; picker + flow + team
  views updated; `convex/schema.ts` `teams.source` is `google_sheets | manual`.
- Manual broadcast tool: `src/core/broadcast/*` (settings, tournament, email,
  ics), `convex/broadcast.ts` (dispatch action + internal helpers),
  `convex/activity.ts` (dashboard feeds), `convex/http.ts` (unsubscribe route),
  `teams.broadcast` + `contacts.unsubscribeToken` + `changeLog` + `sentAlerts`
  schema, the compose / settings UI, and the test suites.
