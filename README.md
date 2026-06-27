# Lacrosse Sync

Schedule sync and alerts for lacrosse teams. Lacrosse Sync pulls game and
practice schedules from external sources, detects changes, and sends updates and
reminders to the team (players, parents, staff).

Version 1 is single-tenant, configured for two teams: Loyola HS (synced from a
Google Sheet) and LALC (a manual team the coach broadcasts updates to). The
connector and dispatch layers are built so multi-tenant can be added later
without reworking them.

## Stack

- **Frontend:** Next.js 15 (App Router), TypeScript strict, Tailwind CSS v4
- **Backend:** Convex (database, scheduled functions, HTTP actions, realtime)
- **Auth:** Convex Auth — email magic link (Resend) plus Google OAuth
- **Email:** Resend
- **Testing:** Vitest + convex-test

## Phase status

- **Done:** sign in, create a team (Google Sheets or manual), manage contacts.
- **Done:** manual broadcast tool — quick updates and tournament schedules,
  per-team greeting/closing/templates, individual per-recipient emails, ICS
  attachments, unsubscribe, and dashboard activity. See
  `docs/phase-2-broadcast.md`.
- **Pending:** Google Sheets source + 15-minute poll (the Loyola side), and the
  automatic diff engine that reuses the same dispatch path.
- **Pending:** SMS channel (off by default) and production deploy.
- **Deferred:** an authenticated webhook endpoint + iOS Shortcut to fire a
  manual broadcast from the TourneyMachine share sheet.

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
