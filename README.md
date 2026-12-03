# Sisa Kantin: canteen food waste platform (SDG 12.3.1(b))

Design and planning repo for the school canteen food-waste baseline platform
(Sustainability Ecosystem Framework, Hulu Selangor pilot).

## What's here

| Path | What it is |
|---|---|
| `mockups/` | Static, clickable mockups: 12 MVP screens + 5 edge states. Open `mockups/index.html`. |
| `docs/BRIEF.md` | Product brief v3: scope, formulas, constants, data model, milestones |
| `docs/ARCHITECTURE.md` | System architecture, layers, data, access, CI/CD, ADR index |
| `docs/PLAYBOOK.md` | How we build ("Build With Me" method): gates, ticket loop, ship checklist |
| `docs/BRIEF-v2.md` | Earlier brief, superseded by v3 |

## Mockups

- Plain HTML + one shared `app.css`; no build step.
- Deployed to Vercel as a static site (`vercel.json` serves the `mockups/` folder).
- All schools, people and numbers are demo data. Nothing is saved.
- Start the phone walkthrough at `02-Home.html`. On the Log screen the totals update live.
- Source of truth for the designs is the Claude Design canvas; these pages are an export of it.
