# Lacrosse Sync — Phase 1 plan (as built)

Product name: **Lacrosse Sync** (package `lacrosse-sync`), used consistently
across the package name, email templates, and UI.

> **Revised after Phase 1.** The SportsEngine / TourneyMachine API connector is
> removed; the club side (LALC) is now a manual team the coach broadcasts to. See
> **`docs/plan-revision.md`** for the authoritative source model and roadmap.
> Notes below have been updated to match.

Phase 1 goal: a coach signs in (magic link or Google), creates a team (synced
via Google Sheets, or manual), and manages a contact roster with emails. This
phase builds the scaffold, auth, schema, dashboard shell, team-creation flow,
and contact management, and fixes the architectural contracts (`NormalizedEvent`,
`ScheduleSource`) that later phases fill in.

## Locked decisions

| Decision         | Choice                                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Product name     | Lacrosse Sync / `lacrosse-sync`                                                                                                                  |
| TypeScript       | 5.x line (5.9.3), not 6.x                                                                                                                        |
| Package manager  | npm, lockfile committed                                                                                                                          |
| Tailwind         | v4 (CSS-first, no `tailwind.config.ts`)                                                                                                          |
| ESLint           | 9.x via flat config, run through the ESLint CLI (`eslint .`)                                                                                     |
| `@auth/core`     | pinned exactly to 0.41.2 (npm `latest` is a stale 0.34.3)                                                                                        |
| Magic-link email | plain inline HTML, off React's server renderer (Convex-runtime safe)                                                                             |
| Resend (Phase 3) | assume paid tier (~50k sends); instant per-recipient alerts, no throttling gymnastics; daily digest is a user preference, not a quota workaround |

## Resend dispatch design note (for Phase 3)

Phase 3 dispatch sends instant, per-change alerts to the full recipient list,
one send per recipient, with no batching or rate-limit workarounds. The paid
Resend tier (about 50k sends/month) comfortably covers a 60 to 100 person roster
per change, and magic-link auth shares that quota. The once-daily digest is a
per-team preference for recipients who do not want instant pings, not a way to
dodge a cap.

## Versions (exact)

Dependencies: `next@15.5.19`, `react@19.2.7`, `react-dom@19.2.7`,
`convex@1.42.0`, `@convex-dev/auth@0.0.94`, `@auth/core@0.41.2`, `resend@6.16.0`.

Dev: `typescript@5.9.3`, `@types/node@26.0.1`, `@types/react@19.2.17`,
`@types/react-dom@19.2.3`, `@eslint/eslintrc@^3.3.1`, `eslint@9.39.4`,
`eslint-config-next@15.5.19`, `prettier@3.8.5`,
`prettier-plugin-tailwindcss@0.8.0`, `tailwindcss@4.3.1`,
`@tailwindcss/postcss@4.3.1`, `postcss@8.5.15`, `vitest@4.1.9`,
`@vitest/coverage-v8@4.1.9`, `convex-test@0.0.54`, `@edge-runtime/vm@5.0.0`.

Deferred (pinned, added in their phase): `google-auth-library@10.9.0` (P2),
`ics@3.12.0` (P3), `twilio@5.10.2` (P5). React Email
(`@react-email/components`, `react-email`) moves to Phase 3 with the alert
templates; Phase 1's single transactional email is plain HTML for runtime
safety. `graphql-request` / `graphql` are no longer planned (SportsEngine
connector shelved).

## File structure (as built)

```
convex/
  _generated/        committed so CI typechecks without a deployment
  schema.ts          authTables + teams + contacts (typed sourceConfig union)
  auth.ts            convexAuth({ providers: [Google, ResendMagicLink] })
  auth.config.ts
  http.ts            auth.addHttpRoutes
  ResendMagicLink.ts branded magic-link provider (Resend SDK)
  users.ts           currentUser query
  teams.ts           list / get / create / setActive (owner-scoped)
  contacts.ts        listByTeam / add / update / remove
  teams.test.ts      convex-test
  contacts.test.ts   convex-test
  tsconfig.json
emails/
  magicLink.ts       plain-HTML magic-link template
src/
  middleware.ts      route protection (redirects)
  app/
    layout.tsx       Convex Auth providers + Inter font
    globals.css      @import "tailwindcss" + @theme tokens (indigo)
    ConvexClientProvider.tsx
    page.tsx                     "/" sign-in
    dashboard/page.tsx
    teams/new/page.tsx
    teams/[id]/page.tsx
    teams/[id]/contacts/page.tsx
  components/
    ui/              Button, Input, Select, Field, Card, Badge, Table, EmptyState
    Brand.tsx        Mark + Wordmark
    SignInForm.tsx, TopBar.tsx, TeamsTable.tsx
    SourcePicker.tsx, GoogleSheetsForm.tsx, ManualTeamForm.tsx, NewTeamFlow.tsx
    TeamDetail.tsx, ContactsManager.tsx
  core/
    types.ts         NormalizedEvent, ScheduleSource, ChangeRecord, ChangeKind
    sourceConfig.ts  discriminated-union validator + derived types
    validation.ts    isValidEmail, normalizeEmail, blankToNull
  lib/
    cn.ts
docs/
  phase-1-plan.md
```

Later-phase files (not created in Phase 1): `convex/sync.ts`, `dispatch.ts`,
`notifications.ts`, `crons.ts`, `digest.ts`, `broadcast.ts`;
`src/sources/googleSheets`; `src/core/normalize`, `diff`, `templates`. (The
shelved SportsEngine source would add `src/sources/sportsEngine`.)

## Phase 1 schema (users, teams, contacts)

`users` and the session/account/verification tables come from Convex Auth's
`authTables`. `teams.sourceConfig` is a discriminated union on `kind`, not
`any`. Indexes: `teams.by_owner`, `teams.by_active`, `contacts.by_team`.

## Auth flow and env vars

Two providers: branded magic link (Resend SDK) and Google OAuth. Route
protection is in `src/middleware.ts` (redirects unauthenticated users away from
`/dashboard` and `/teams/*`). `convexAuth.isAuthenticated()` is awaited.

Deployment env (set with `npx convex env set`): `SITE_URL`, `AUTH_GOOGLE_ID`,
`AUTH_GOOGLE_SECRET`, `AUTH_RESEND_KEY`, `AUTH_EMAIL_FROM`, plus the
auto-generated `JWT_PRIVATE_KEY` / `JWKS` / `CONVEX_SITE_URL`. Next env:
`NEXT_PUBLIC_CONVEX_URL` in `.env.local`. The Google callback registers against
the `.convex.site` domain.

## Routes

- `/` sign-in (magic link + Google, check-your-email state)
- `/dashboard` teams table with status/placeholder columns + empty recent panels
- `/teams/new` source picker then Google Sheets config form / manual team name
- `/teams/[id]` source + saved config, contacts summary, schedule placeholder
- `/teams/[id]/contacts` roster CRUD (add / inline edit / remove)

## Deliverable checklist

Scaffold and tooling

- [x] Next.js 15.5.19 App Router, TypeScript strict, pinned toolchain
- [x] Tailwind v4 with indigo `@theme` tokens, Inter via `next/font`
- [x] ESLint 9 flat config + Prettier with the Tailwind class-sort plugin
- [x] Vitest 4 + convex-test (edge-runtime) configured; coverage script wired
- [x] `.env.example`, `.gitignore`, `.nvmrc`, README; lockfile committed

Backend

- [x] schema with authTables + teams + contacts (typed `sourceConfig`, indexes)
- [x] Convex Auth wired: `auth.ts`, `auth.config.ts`, `http.ts`
- [x] branded magic-link provider via Resend
- [x] Google OAuth provider configured
- [x] `teams` CRUD and `contacts` CRUD, owner-scoped with auth guards
- [x] `users.currentUser`

Frontend

- [x] `/` sign-in (magic link + Google), route guard via middleware
- [x] `/dashboard` shell: teams table + empty recent panels
- [x] `/teams/new` source picker to config forms to team creation
- [x] `/teams/[id]` source/config, contacts summary, schedule placeholder
- [x] `/teams/[id]/contacts` add / edit / remove contacts
- [x] UI primitives on the design tokens

Tests and gates

- [x] `teams.test.ts` / `contacts.test.ts`: CRUD + owner-scoping + auth guards
- [x] `tsc --noEmit`, `eslint .`, `vitest run`, and `next build` all pass

Architectural contracts

- [x] `src/core/types.ts` contracts (no implementations)
- [x] `src/core/sourceConfig.ts` discriminated union shared by forms + Convex

## Validation run in this environment

- `tsc --noEmit`: clean
- `eslint .`: clean
- `vitest run`: 10/10 pass (Convex functions against the in-memory runtime)
- `prettier --check`: clean
- `next build`: success, all 6 routes compiled, middleware bundled

The live end-to-end test (real magic-link email, Google OAuth redirect, team
creation persisted in a cloud deployment) requires a Convex deployment plus
Resend and Google credentials, which are not available in the build sandbox. The
backend logic for that flow is covered by the convex-test suite; the browser
walk-through should be run locally once the env vars above are set.
