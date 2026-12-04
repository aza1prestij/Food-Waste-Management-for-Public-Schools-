# RUNBOOK.md: run, deploy, migrate

## Local development

1. Node 22+. `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the **dev** branch values (Neon Console → branch `dev` → Connect). Never use production values locally.
3. `npm run db:migrate` then `npm run db:seed` (refuses to run twice). Add `SEED_LEAD_EMAIL=you@example.my` to invite yourself as programme lead.
4. `npm run dev`. To skip the magic link locally, set `DEV_AUTH_EMAIL` to an invited email; this is ignored on Vercel.

Checks before a PR: `npm run typecheck && npm run lint && npm run test:coverage && npm run build`. CI runs the same and fails if `schema.ts` changed without a committed migration.

## Neon Auth set-up (per branch)

Each Neon branch has its own auth. For a branch:
1. Enable Auth (Console → Better Auth) and the **Magic Link** plugin (link expiry 15 min).
   **Turn email + password sign-in off** and leave social providers off: access is granted by verified email, so magic link must be the only way in. The app also ignores unverified emails.
2. Add the site's origin under trusted domains (localhost is pre-approved).
3. Set `NEON_AUTH_BASE_URL` (that branch's Auth URL) and a new random `NEON_AUTH_COOKIE_SECRET` (`openssl rand -base64 32`).
4. For production, configure a real email provider (Neon's shared sender is for development).

## Known limits (pilot)

- The sign-in form says whether an email is invited (helpful for staff; it also lets someone test addresses). There is no rate limit yet.
- "Change for today" lets a logger override enrolment and portions for one day; values are stored as that day's snapshot and recorded in the change log.
- Overlapping compost periods are refused by the app, not yet by a database constraint.
- Export downloads are logged when the file is built.

## Deploy

Branch → PR → Vercel Preview → smoke test (PLAYBOOK §7) → different-model review → merge → Production.

## Production migrations (a person runs these, never the agent)

1. In Neon, branch production (`pre-migrate-YYYYMMDD`).
2. Point `DATABASE_URL_UNPOOLED` at that branch and run `npm run db:migrate`; click through the main journey.
3. Take a `pg_dump` backup of production to storage only the team can reach.
4. At a quiet hour, run `ALLOW_PROD_MIGRATE=1 npm run db:migrate` against production.
5. Keep the pre-migrate branch for 1–2 days, then delete it.

Never seed production. To start a real cohort, run `npm run db:bootstrap` (see the comment in `src/db/bootstrap.ts`); the lead then adds schools under Schools → Add school and invites people under Users. The seed script refuses when `VERCEL_ENV=production`.

## Backups

Neon point-in-time restore first; plus a weekly `pg_dump`. Rehearse one restore before the pilot starts.
