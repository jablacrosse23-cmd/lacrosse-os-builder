# Manual broadcast tool

The club side is a manual broadcast the coach triggers. This is the in-app
"Send update" feature: compose a message, see exactly what families will get,
and send it as an individual email to each contact.

## Email shape

Every broadcast email follows the coach's structure, configurable per team:

- a greeting line (e.g. "Dear LALC Families," or "Dear Loyola Lacrosse
  Families,"),
- the message body,
- a closing ("Be the Best!") and signature ("- Coach").

Clean indigo/Inter, warm and plain. No corporate styling, no marketing footer.
The only footer is an optional "calendar invite attached" note and the
unsubscribe link.

## Two compose modes

`/teams/[id]/send`. A live preview (rendered in an iframe from the same code
that builds the real email) sits beside the editor in both modes.

1. **Quick update** (default). A message box plus one-tap template chips that
   pre-fill editable text. Defaults (all editable per team):
   - Practice cancelled today.
   - Practice time changed to \_\_\_.
   - Game time changed to \_\_\_.
   - Location moved to \_\_\_.
   - Field change: now at \_\_\_.
   - There has been a schedule change. Updated details below: \_\_\_
2. **Tournament schedule**. A structured form (event name, dates, location
   name, street address, optional schedule link, then day-grouped game rows of
   time / opponent / field, with an optional per-day date and a "Sunday schedule
   TBD" note). It renders into the multi-game layout the coach already sends.

## Dispatch (both modes)

- **One individual email per recipient. Never a shared To/Cc. Hard rule**, and
  the convex-test suite asserts it (each send has a single `to`, no cc/bcc).
- Respects each contact's `emailEnabled`.
- `reply_to` is the coach, so replies come only to the coach.
- Optional add-to-calendar `.ics` attachment when a tournament day has a date
  and a game has a time (floating local times).
- One-click unsubscribe link per recipient (flips that contact's
  `emailEnabled`), served by a Convex HTTP action at `/unsubscribe`.
- Writes a `changeLog` row (kind `broadcast`, with subject + preview) and one
  `sentAlerts` row per recipient, so broadcasts show in the dashboard's
  recent-activity panels alongside future automatic alerts.

## Per-team settings

`/teams/[id]/settings`: greeting, closing, signature, and the editable
quick-template list. Stored on the team (`teams.broadcast`) and persisted.
Defaults are applied in code so a team works before anything is customized.

## Reply All note

With individual sends, a parent hitting Reply All no longer reaches the whole
group; replies come to the coach. That is the intended behavior. For a thread
where families should talk to each other, handle it the old way.

## Deferred (documented, not built)

An iOS Shortcut that posts to a Convex HTTP webhook to fire a manual update from
the TourneyMachine share sheet. The plan is to add one authenticated webhook
endpoint (`POST { teamId, message }`, behind a secret token) that reuses the
broadcast path, so the Shortcut becomes a phone-only addition with no app-side
change. Not built yet; the Shortcut itself is out of scope.

## Tests

`src/core/broadcast/broadcast.test.ts` (rendering, parsing, ICS, settings) and
`convex/broadcast.test.ts` (dispatch via a mocked Resend SDK: privacy rule,
emailEnabled, ICS attachment, reply-to, failure recording, ownership,
unsubscribe).

## Not in this build

Google Sheets sync (the Loyola side) and the automatic diff engine are still
pending. When they land, sheet changes flow through this same dispatch path.
