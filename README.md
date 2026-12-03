# Sisa Kantin: canteen food waste platform (SDG 12.3.1(b))

Design and planning repo for the school canteen food-waste baseline platform
(Sustainability Ecosystem Framework, Hulu Selangor pilot).

## What's here

| Path | What it is |
|---|---|
| `docs/TICKETS.md` | **Start here for the build:** 16 MVP tickets, v1.1 backlog, traceability |
| `docs/ARCHITECTURE.md` | How it is built (v0.3, MVP scope in §1.1): stack, layers, data, access, CI/CD, ADR index |
| `docs/PLAYBOOK.md` | How we work ("Build With Me" method): gates, ticket loop, ship checklist |
| `docs/BRIEF.md` | One-page brief: who it's for, MVP scope, user stories, done means |
| `docs/DECISIONS.md` | Decision records ADR-001…016 |
| `docs/BRIEF-v3.md` | Full v3 spec: formulas, constants, sources (formula reference for the MVP) |
| `AGENTS.md` | House rules for any coding agent (`CLAUDE.md` points here) |
| `docs/BRIEF-v2.md` | Earlier brief, superseded |
| `mockups/` | Static, clickable mockups: 12 screens + 5 edge states (some screens are v1.1). Open `mockups/index.html`. |

## Mockups

- Plain HTML + one shared `app.css`; no build step.
- Deployed to Vercel as a static site (`vercel.json` serves the `mockups/` folder).
- All schools, people and numbers are demo data. Nothing is saved.
- Start the phone walkthrough at `02-Home.html`. On the Log screen the totals update live.
- Source of truth for the designs is the Claude Design canvas; these pages are an export of it.
