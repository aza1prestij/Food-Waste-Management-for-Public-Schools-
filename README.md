# Sisa Kantin: canteen food waste platform (SDG 12.3.1(b))

A mobile-first web app for the school canteen food-waste baseline (Sustainability Ecosystem Framework, Hulu Selangor pilot). Canteen staff log daily kitchen and plate waste in under a minute; coordinators and programme leads see per-school and cohort results against the 12.2 g/student/day baseline and export a UNEP Food Waste Index Level 2 dataset.

## What's here

| Path | What it is |
|---|---|
| `src/domain` | Pure calculation engine: every formula and constant, with citations and golden-fixture tests |
| `src/schemas` | Zod validation shared by forms and server |
| `src/db` | Drizzle schema (integer grams and sen, "never break" constraints), migrate and seed scripts |
| `src/server` | Session, role/school access checks, server actions and services |
| `src/app`, `src/components` | Next.js pages, built from the mockups |
| `drizzle/` | Generated SQL migrations (committed, reviewed) |
| `docs/` | Brief, architecture, playbook, decisions (ADR log), runbook |
| `mockups/` | The original static mockups (reference only) |

## Screens

Phone: home, log daily audit (with live preview, 50 kg warning, "did you mean grams?", one-audit-per-day replace flow), result card, history, compost & diversion, weighing guide.
Laptop: school dashboard, school profile, cohort dashboard, export (CSV/JSON), users (invite-only), sign-in by magic link, 404.

## Run it

See `docs/RUNBOOK.md`. In short: Node 22, `npm install`, fill `.env.local` from `.env.example` with **dev** branch values, `npm run db:migrate && npm run db:seed`, `npm run dev`.

Stack: Next.js 16, TypeScript (strict), Tailwind 4, Drizzle + Neon Postgres, Neon Auth (Managed Better Auth), Zod 4, Vitest. Hosted on Vercel (`sin1`) with Neon in Singapore. Live at https://sisa-kantin.vercel.app (also https://sisa-kantin-mockups.vercel.app).

All schools, people and numbers in the seed are demo data.
