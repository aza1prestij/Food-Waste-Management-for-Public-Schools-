# House rules: Sisa Kantin (canteen food waste platform)

Read `docs/BRIEF.md` and `docs/ARCHITECTURE.md` first. Anything listed as Out of scope stays out.

- Discuss the approach and wait for an OK before writing code.
- Weights are integer grams, money is integer sen. Never floating point in storage.
- Every formula and constant lives in `src/domain`, has a test and a citation comment. Bump `CONSTANTS_VERSION` when a constant changes.
- `src/domain` is pure: no React, Next, Zod, Drizzle, `process.env` or `Date.now()`. ESLint enforces the layer rules.
- All database access is on the server, with an ownership check by role and school (`src/server/access.ts`). Another school's record is a 404.
- Never put a secret in code, Git, chat or a client-side variable. `.env.example` lists names only.
- Agents work against the Neon `dev` branch only. Never run migrations, seeds or deletes on production. Propose; a person approves and runs them (`docs/RUNBOOK.md`).
- Schema changes: edit `src/db/schema.ts` → `npm run db:generate` → commit the SQL in `drizzle/`. Never `drizzle-kit push`.
- Before anything destructive, stop and say "Let's discuss approach."
- A different model reviews every change before merge.
- Explain each change in plain English before committing. One idea per commit.

## This Next.js version

This repo uses Next.js 16. APIs and conventions may differ from older training data: read the relevant guide in `node_modules/next/dist/docs/` before writing framework code, and heed deprecation notices.
