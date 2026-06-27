# Plan revision — manual club side, SportsEngine shelved

Revision made before Phase 2. This is the authoritative record for the source
model and the roadmap from here on. `docs/phase-1-plan.md` is the historical
Phase 1 plan, updated to match.

## Why

There is no SportsEngine / TourneyMachine API access, and getting it is
uncertain. The club side becomes a manual broadcast the coach triggers, rather
than an API integration.

## Source model

The `sourceConfig` discriminated union now has two members:

- **`google_sheets`** — unchanged. `{ kind, spreadsheetId, range, timezone }`.
  Synced on a poll (Phase 2).
- **`manual`** — new. `{ kind }` only. No external sync, no polling, no API
  config. The team holds a name and its contact roster; the coach broadcasts
  updates to it by hand.

The `sportsengine` member is removed. The team-creation source picker now offers
"Google Sheets" and "Manual updates" (described as "updates I send myself from my
phone"). The SportsEngine config form is deleted.

This change is safe because the project has no production data yet. Removing a
union member from a deployed Convex schema while documents use it would fail
schema validation, so it must happen before launch.

## Roadmap

| Phase | Scope                                                                                          | Status    |
| ----- | ---------------------------------------------------------------------------------------------- | --------- |
| 2     | `GoogleSheetsSource` + normalize + 15-minute poll                                              | unchanged |
| 3     | diff engine + email dispatch via Resend (paid tier), instant vs daily digest, unsubscribe, ICS | unchanged |
| 4     | **in-app "Send update" broadcast for manual teams** (replaces the old SportsEngine connector)  | new       |
| 5     | polish, SMS channel (off by default), sync-health view, CSV import, deploy                     | unchanged |

The old Phase 4 (SportsEngine GraphQL client, OAuth2, change webhook,
fixture-tested normalizer) is dropped entirely. See "Shelved" below.

## New Phase 4 — manual broadcast

On a manual team's page, a compose box: the coach types a short plain-text
update and sends it to that team's contacts through the **exact same dispatch
path** Phase 3 builds for sheet changes:

- same recipient resolution (the team's contacts),
- same email template,
- same `sentAlerts` logging,
- same per-contact `emailEnabled` / `smsEnabled` preferences.

The send is recorded in the **change log** and **sent-alerts** tables, so manual
broadcasts show up in the dashboard's recent-activity panels alongside automatic
sheet-change alerts. Concretely, a broadcast writes a `changeLog` row (a
broadcast-kind change carrying the message) and one `sentAlerts` row per
recipient per channel, identical to the automatic path.

Build this right after Phase 3 dispatch exists, since it reuses that pipeline.

## Deferred — iOS Shortcut (note, do not build)

Later, an iOS Shortcut could POST to a Convex HTTP webhook so the coach fires a
manual update straight from the TourneyMachine share sheet without opening the
app.

To make that a phone-only addition later (no app-side code change when it
happens), Phase 4 **stubs a single authenticated webhook endpoint** now:

- a Convex HTTP action that accepts an authenticated `POST` of `{ teamId,
message }`,
- guarded by a secret token (a Convex env var), checked before doing anything,
- which runs the same broadcast path as the in-app compose box.

Off the critical path, behind the token. The Shortcut itself is **not** built.

## Shelved — SportsEngine

Kept only as a documented future option in case API access is ever obtained: a
`SportsEngineSource` implementing the same `ScheduleSource` contract would slot
into the identical diff-and-dispatch pipeline with no changes to the diff or
dispatch layers.

## Naming

The club team is **LALC** (not "LALC 2028"). Use LALC wherever a sample team name
appears.

## Changes applied in this revision

- `src/core/sourceConfig.ts`: `manual` replaces `sportsengine` in the union;
  `ManualConfig` type; `SOURCE_LABELS` updated.
- `convex/schema.ts`: `teams.source` union is now `google_sheets | manual`.
- `src/components/ManualTeamForm.tsx`: new (team name only).
- `src/components/SportsEngineForm.tsx`: deleted.
- `SourcePicker.tsx`, `NewTeamFlow.tsx`: offer / route to the manual option.
- `TeamDetail.tsx`, `TeamsTable.tsx`: manual teams show no source config and no
  schedule card.
- `src/core/types.ts`: `EventSource` is `google_sheets`; SportsEngine noted as
  shelved.
- `convex/teams.test.ts`: added a manual-team creation test.
- Sample team name is LALC throughout.
