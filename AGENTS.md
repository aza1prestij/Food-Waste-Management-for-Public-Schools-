# House rules: Sisa Kantin (canteen food waste platform)

Read these before every task. If a rule and a request conflict, stop and say so.

## Before you write anything
- Discuss the approach and wait for my OK before writing code.
- Read `docs/BRIEF.md` first. Anything listed as **Out** stays out.
- Read the ticket in `docs/TICKETS.md` and the `docs/ARCHITECTURE.md` sections it cites.
- If the ticket and ARCHITECTURE.md disagree, stop and say so. ARCHITECTURE is fixed first, then the ticket.
- Items marked **(v1.1)** in ARCHITECTURE are not built in the MVP.
- Build one ticket per branch. Build step 1 only, then stop and show me.

## Numbers
- Weights are **integer grams**, money is **integer sen**. Never floating point in storage.
- kg → grams happens once, in `src/schemas`, with `Math.round(kg * 1000)`.
- Every formula and constant lives in `src/domain`, with a test and a citation comment.
- `src/domain` imports nothing outside itself: no React, TanStack, Drizzle, Zod, `process.env` or `Date.now()`.
- Divide-by-zero returns `null`, never `NaN` or `Infinity`.
- A changed constant bumps `CONSTANTS_VERSION`. A drifting golden fixture is a bug, not a test to update.

## Data and access
- All database access is on the server, with an ownership check by role and school (ARCHITECTURE §8.2).
- Another school's record returns 404, not 403.
- Schema changes: edit `src/db/schema.ts` → `npm run db:generate` → commit the SQL. **Never `drizzle-kit push`.**
- No student-level data. Ever.

## Safety gates
- Never put a secret in code, Git, chat or a client-side variable. `.env.example` holds names only.
- Work against the Neon **dev** branch only. You never get production credentials.
- Never run migrations, deletes or resets on production. Propose; I approve and run them.
- Before anything destructive anywhere, stop and ask.

## Finishing a ticket
- Explain each change in plain English before committing. One idea per commit.
- Meet the Definition of Done in `docs/PLAYBOOK.md` §6, including a test for at least one failure path.
- Fill in the PR template: ticket ID, Preview link, architecture refs.
- If the change alters the architecture, update `docs/ARCHITECTURE.md` in the same PR.
- A different model reviews the diff before merge. Don't review your own work as final.
