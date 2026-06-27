# Lacrosse Sync

A manual broadcast tool for lacrosse coaches. Lacrosse Sync lets a coach compose
an update — a quick message or a structured tournament schedule — and send it as
an individual email to each person on a team (players, parents, staff).

Version 1 is single-tenant with two manual teams, Loyola and LALC. The dispatch
layer is built so multi-tenant can be added later without reworking it. There is
no automatic schedule sync in v1, by choice (see `docs/plan-revision.md`).

## Stack

- **Frontend:** Next.js 15 (App Router), TypeScript strict, Tailwind CSS v4
- **Backend:** Convex (database, scheduled functions, HTTP actions, realtime)
- **Auth:** Convex Auth — email magic link (Resend) plus Google OAuth
- **Email:** Resend
- **Testing:** Vitest + convex-test

## Phase status

- **Shipped (v1):** sign in, manage teams and contacts, and the manual broadcast
  tool — quick updates and tournament schedules, per-team greeting/closing/
  templates, individual per-recipient emails, ICS attachments, unsubscribe, and
  dashboard activity. See `docs/phase-2-broadcast.md`.
- **Not yet run:** the live send test (a real email on a phone, one copy per
  person). Logic is fully tested, but the on-device proof is the local test the
  coach runs with their own addresses and a Resend key.
- **Future, deferred, may never build:** automatic Google Sheets sync + a diff
  engine. The manual tool is deliberately the product; see `docs/plan-revision.md`.
- **Deferred (not built):** SMS channel, production deploy, and an authenticated
  webhook + iOS Shortcut to fire a broadcast from the TourneyMachine share sheet.

The SportsEngine / TourneyMachine API connector is shelved (no API access). See
`docs/phase-1-plan.md`, `docs/plan-revision.md`, and `docs/phase-2-broadcast.md`
for the full history.

## Prerequisites

- Node 20.9+ (a `.nvmrc` pins 22)
- A Convex account (`npx convex dev` will walk you through it)
- A Resend API key (for the magic-link sign-in email)
- A Google OAuth client id and secret (for Google sign-in)

## Setup

```bash
npm install

# 1. Configure the Convex deployment. This writes NEXT_PUBLIC_CONVEX_URL into
#    .env.local and (re)generates convex/_generated.
npx convex dev

# 2. In a separate terminal, scaffold Convex Auth. This generates the JWT
#    signing keys (JWT_PRIVATE_KEY, JWKS) and SITE_URL on the deployment.
npx @convex-dev/auth

# 3. Set the remaining deployment env vars.
npx convex env set SITE_URL http://localhost:3000
npx convex env set AUTH_GOOGLE_ID <google-oauth-client-id>
npx convex env set AUTH_GOOGLE_SECRET <google-oauth-client-secret>
npx convex env set AUTH_RESEND_KEY <resend-api-key>
npx convex env set AUTH_EMAIL_FROM "Lacrosse Sync <no-reply@your-domain.com>"
```

Register the Google OAuth redirect URI as
`https://<your-deployment>.convex.site/api/auth/callback/google` (the `.site`
HTTP-actions domain, not `.cloud` and not the Next.js origin).

Then run the app and the backend together:

```bash
npm run dev          # Next.js on http://localhost:3000
npx convex dev       # Convex backend, in a second terminal
```

## Scripts

| Script                | What it does                                |
| --------------------- | ------------------------------------------- |
| `npm run dev`         | Next.js dev server                          |
| `npm run dev:backend` | Convex dev (push functions, watch, codegen) |
| `npm run build`       | Production Next.js build                    |
| `npm run lint`        | ESLint (flat config)                        |
| `npm run typecheck`   | `tsc --noEmit`                              |
| `npm run test`        | Vitest (Convex functions via convex-test)   |
| `npm run coverage`    | Vitest with V8 coverage                     |
| `npm run format`      | Prettier write                              |

## Project layout

```
convex/          Convex schema, auth wiring, and functions (teams, contacts, users)
emails/          Email templates (Phase 1: magic-link)
src/app/         App Router routes (sign-in, dashboard, team, contacts)
src/components/  UI primitives and feature components
src/core/        Pure, side-effect-free logic and shared contracts
src/sources/     Schedule source connectors (Phase 2 and Phase 4)
```

`convex/_generated` is committed so the project typechecks in CI without a
deployment. Running `npx convex dev` regenerates it.

## Secrets

All secrets live in Convex deployment environment variables (set with
`npx convex env set`), never in the repo. `NEXT_PUBLIC_CONVEX_URL` is the only
value in `.env.local`. See `.env.example`.
