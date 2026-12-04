# TICKETS.md — MVP build tickets for the Canteen Food Waste Platform

> **Status:** v2 (MVP) · 3 Dec 2026 · aligned with `ARCHITECTURE.md` v0.3
> **Scope:** ADR-016. Phase 1 only: log, result card, school dashboard and CSV export, for 1–3 schools over one term. Everything else is in the **v1.1 backlog** at the end.
> **Rule:** every ticket cites ARCHITECTURE sections or ADRs. A ticket and ARCHITECTURE disagree → **fix ARCHITECTURE first**, then the ticket.
> **Size:** tickets merge small steps and may take 1–2 hours. The app works after every ticket.
> **Every ticket meets the Definition of Done** in `PLAYBOOK.md` §6 (phone check, main + failure path tests, Zod on server, ownership check, polite errors, no secrets, different-model review, one idea per commit, fixture + citation for any formula, ARCHITECTURE updated if changed).

**16 tickets** — Set-up: 2 · Engine and skeleton: 5 · Core flow: 7 · Pilot-ready: 2.
**Owner:** `agent` = built by the coding agent on a branch · `human` = you (credentials, decisions, production).

**Progress:** MVP-01 ✅ (4 Dec 2026) · next: MVP-02

**Gates**
- MVP-03 cannot start until **ADR-001 and ADR-002 are Accepted** (MVP-02).
- MVP-07 cannot freeze fixtures until **ADR-003 to ADR-009 and ADR-013 are Accepted** (MVP-02).
- The pilot cannot start until MVP-16's **rehearsed restore** is done.

---

## M0 — Set-up

### MVP-01 · Accounts and safety rules
**Status:** ✅ Done 4 Dec 2026. Neon project `sisa-kantin` (`calm-wind-12264898`) in `aws-ap-southeast-1`, free plan, org `org-polished-base-55783920`. Vercel team `nur-azalila`. Password manager and 2FA on GitHub, Vercel, Neon confirmed by owner. Usage alerts: both accounts on free plans with hard limits (no billing exposure); **add spend alerts when either is upgraded.**
**Outcome:** Accounts exist, secured, in Singapore, with spend alerts.
**Acceptance:**
- Password manager; 2FA on GitHub, Vercel, Neon.
- Vercel team; Neon project in `aws-ap-southeast-1`.
- Usage alerts on Vercel and Neon.
**Out of scope:** repo contents · **Data:** none · **Risk:** low · **Depends:** — · **Owner:** human · **Refs:** §2, §11, ADR-011

### MVP-02 · One-page BRIEF, AGENTS.md, decisions
**Outcome:** The build has a short brief, house rules and settled decisions.
**Acceptance:**
- One-page `docs/BRIEF.md` (book template), scoped to the MVP (§1.1); v3 spec kept as `docs/BRIEF-v3.md`; sceptical-reviewer prompt run.
- `AGENTS.md` (repo root) with PLAYBOOK §6 rules; `CLAUDE.md` = "Read AGENTS.md".
- `docs/DECISIONS.md` with ADR-001…016. **ADR-001, 002, 003–009, 013 Accepted.**
- README links updated.
**Out of scope:** METHODOLOGY/DATA-MODEL split (v1.1) · **Data:** none · **Risk:** medium (blocks build) · **Depends:** — · **Owner:** human + agent · **Refs:** §0, §1.1, §16

---

## M1 — Engine and skeleton

### MVP-03 · Repo, CI, layer rules, PR template
**Outcome:** A running TanStack Start app where bad code can't merge.
**Acceptance:**
- TanStack Start + React, `strict: true`, Tailwind, Vitest, ESLint; folder skeleton per §5; hello page.
- GitHub Actions: `tsc --noEmit`, ESLint, Vitest, build; required on `main`; squash-merge.
- ESLint layer rules per §4 (domain bans Zod, React, Drizzle, `process.env`, `Date.now()`); a failing example proves it.
- `.github/pull_request_template.md` per §12.
**Out of scope:** DB, auth · **Data:** none · **Risk:** low · **Depends:** MVP-02 · **Owner:** agent (+ human for repo settings) · **Refs:** §3, §4, §5, §12, ADR-001

### MVP-04 · Vercel production and Neon dev database
**Outcome:** A live production URL, and a server that can reach the dev database.
**Acceptance:**
- Vercel linked to GitHub, functions in `sin1`; preview per PR; production hello page over HTTPS.
- `.env.example` with names only.
- `vercel.json` currently serves `mockups/` as a static site: switch it to the app, and keep the mockups reachable (e.g. served at `/mockups` or as a separate Vercel project).
- `drizzle.config.ts`; server-only `src/db/client.ts`; health check `select 1` on the **dev** branch.
**Out of scope:** tables · **Data:** none · **Risk:** low · **Depends:** MVP-03, MVP-01 · **Owner:** agent + human (credentials) · **Refs:** §2, §3, §7.4, §11, ADR-011

### MVP-05 · Engine A: units, constants, metrics, economics
**Outcome:** Exact units and the core ratios.
**Acceptance:**
- Branded `Grams` / `Sen`; `kgToGrams` with `Math.round(kg * 1000)`; type test that plain `number` fails.
- `constants.ts`: every constant with citation; `CONSTANTS_VERSION`.
- `perCapita`, `perPortion`, `inputLossRatio`, `annualisePerStudent`, `economicLoss`, `diversionRate`, `compostYield`, `netMargin`.
- `null` on divide-by-zero; optional `constants` argument; 100% line coverage.
**Out of scope:** UI · **Data:** none · **Risk:** low · **Depends:** MVP-03 · **Owner:** agent · **Refs:** §6.1, §6.2, §6.3, ADR-003, ADR-008

### MVP-06 · Engine B: methane, KPI, totals, baseline
**Outcome:** Modelled figures, progress metrics and the baseline rule.
**Acceptance:**
- `methanePotential` (landfill grams only), `methaneAvoided`, CO₂e (GWP 25, 190 d default, 365 overridable); no 0.53 m³ constant.
- `kpiProgress`, `fwiIndex`, `act672`, `format` (`null` → "—").
- `aggregate`: per operating day; cohort per-capita = Σ g ÷ Σ enrolment-days.
- `resolveBaseline` per ADR-013, tested at 9 and 10 days.
**Out of scope:** UI · **Data:** none · **Risk:** medium (headline numbers) · **Depends:** MVP-05 · **Owner:** agent · **Refs:** §6.2, ADR-005, ADR-006, ADR-007, ADR-009, ADR-013

### MVP-07 · Known-answer tests and input checks
**Outcome:** The paper's numbers are locked into CI; inputs are validated the same way everywhere.
**Acceptance:**
- `src/domain/fixtures.test.ts`: every §6.4 domain row; 100% coverage enforced on `src/domain`.
- Zod schemas for audit, school, export row, membership; audit parses kg → `Grams`; rejects negative, > 500 kg/stream, categories > plate total, future date, enrolment ≤ 0.
- `src/schemas/fixtures.test.ts` holds the validation fixtures.
**Out of scope:** diversion schema (v1.1) · **Data:** none · **Risk:** low · **Depends:** MVP-06, MVP-02 · **Owner:** agent · **Refs:** §6.4, §10, ADR-015

---

## M2 — Core flow

### MVP-08 · Tables, first migration, demo seed
**Outcome:** The database with every "never break" rule, and 10 demo schools.
**Acceptance:**
- `cohorts`, `schools`, `waste_audits`, `memberships`, `audit_events` per §7.1 (not `diversion_logs`), with every §7.2 constraint and the snapshot columns.
- `npm run db:generate` → SQL committed; **never `push`**; applied to dev.
- A test inserts one violating row per constraint and expects failure.
- Idempotent seed: 1 cohort, 10 schools, ~20 days each, baseline period = first 10 days; test that it averages 101.3 kg/day and 12.2 g/student/day; refuses to run in production.
**Out of scope:** diversion table · **Data:** all MVP tables · **Risk:** medium · **Depends:** MVP-04, MVP-07 · **Owner:** agent · **Refs:** §7.1, §7.2, §7.3, §7.4

### MVP-09 · A database copy for each preview
**Outcome:** Previews never touch dev or production data.
**Acceptance:**
- Vercel–Neon integration creates a branch per preview; migrations + seed run on preview only.
- Checked on a test PR.
**Out of scope:** production migration (MVP-16) · **Data:** preview branches · **Risk:** medium · **Depends:** MVP-08 · **Owner:** agent + human (integration) · **Refs:** §7.4, §11

### MVP-10 · Sign-in, memberships, test users
**Outcome:** Invited users sign in by magic link; dev and previews have one user per role.
**Acceptance:**
- Neon Auth magic link; secure `HttpOnly` `SameSite=Lax` cookies; **self sign-up off**.
- `requireSession()` → 401; `auth.ts` returns `{ userId, role, schoolIds, cohortId }`; typed `AppError` → status + polite message.
- `npm run db:seed-users`: lead, coordinator, field in the demo cohort; runs with the preview seed; refuses in production.
**Out of scope:** invite page (v1.1) · **Data:** Neon Auth users, memberships, audit_events · **Risk:** medium · **Depends:** MVP-09 · **Owner:** agent · **Refs:** §8.1, §8.3, §13, §15, ADR-002, ADR-010

### MVP-11 · Access checks and access tests
**Outcome:** Users only ever see their own school(s) or cohort, and tests prove it.
**Acceptance:**
- `assertCanRead/WriteSchool`; query helpers add the scope filter; no unscoped read helper.
- Other school's record → **404**.
- Test suite: every MVP table × role, one allowed and one denied case; runs in CI.
**Out of scope:** — · **Data:** memberships (read) · **Risk:** high (privacy) · **Depends:** MVP-10 · **Owner:** agent · **Refs:** §8.1, §8.2

### MVP-12 · App shell and saving an audit
**Outcome:** Signed-in users see a home page; the server saves audits safely.
**Acceptance:**
- Layout per role at 360 px, taps ≥ 44 px, strings via `t()`; `/` with "Log today".
- `logAudit`: session → Zod → `assertCanWriteSchool` → service; mutations only via server functions.
- Writes enrolment/portions snapshots; upsert on (school, date); `audit_events` row in the same transaction; returns the computed result.
**Out of scope:** form UI (MVP-13) · **Data:** waste_audits, audit_events · **Risk:** high (critical path) · **Depends:** MVP-11 · **Owner:** agent · **Refs:** §7.3, §8.2, §9, §9.1, §14, §15

### MVP-13 · The /log form and result card
**Outcome:** An operator logs a day in under 60 seconds and sees what it means.
**Acceptance:**
- School + today pre-selected; date picker for earlier days; enrolment and portions pre-filled and overridable.
- kg inputs (`inputmode="decimal"`, kg suffix); live g/student and g/portion preview with no network call.
- Soft warnings: > 50 kg/stream; g/student > 10× baseline ("Did you mean grams?").
- Existing day → explicit overwrite confirm (`/log/:date`); future dates rejected.
- Failed save → "Not saved. Your numbers are still here. Try again."; form kept.
- Result card: g/student · g/portion · % input lost · RM lost · CH₄ potential labelled "theoretical"; latest result on `/`. ≤ 2 round-trips.
**Out of scope:** — · **Data:** waste_audits (via MVP-12) · **Risk:** medium · **Depends:** MVP-12 · **Owner:** agent · **Refs:** §9, §9.1, §10, §13, §14

### MVP-14 · School list and school dashboard
**Outcome:** A coordinator sees this term against the baseline on one screen.
**Acceptance:**
- `/schools`: lead sees the cohort list, coordinator their school.
- `/schools/:id`: kg/day, g/student, g/portion, % input lost, RM, simple trend table.
- Baseline label `school` / `reference`; plate-waste KPI shows "needs 10 baseline days" when `null`.
- Measured and modelled in **separate cards**; modelled card carries the disclaimer; `CONSTANTS_VERSION` in footer.
**Out of scope:** charts, cohort dashboard, profile edit (v1.1) · **Data:** read only · **Risk:** medium · **Depends:** MVP-13 · **Owner:** agent · **Refs:** §6.2, §6.3, §9, §9.2, ADR-013

---

## M3 — Pilot-ready

### MVP-15 · CSV export
**Outcome:** The coordinator or lead downloads the data the PPD will receive.
**Acceptance:**
- `buildExport(session, scope, period)` → aggregate per school → `ExportRow` parse → CSV, UTF-8 with BOM.
- Columns per §9.3, incl. `baseline_source`, `constants_version`, `generated_at`; diversion columns empty.
- Coordinator: own school; lead: cohort; field: 404.
- Snapshot test on seeded data.
**Out of scope:** JSON (v1.1) · **Data:** read only · **Risk:** medium · **Depends:** MVP-14 · **Owner:** agent · **Refs:** §8.1, §9, §9.3, §6.3

### MVP-16 · RUNBOOK, restore, release, pilot users
**Outcome:** The pilot can start, and we can recover if something goes wrong.
**Acceptance:**
- `RUNBOOK.md`: deploy; production migration (branch → rehearse → dump → apply → keep branch); add a user (Neon Auth + membership + audit event); weekly `pg_dump`; weekly audit-count SQL query; routine owner and calendar slot named.
- Each pilot school added with `baseline_start…baseline_end` = first 10 operating days of the term (ADR-013).
- One `pg_dump` **restored into a scratch branch**; main journey checked on it.
- `/log` speed checked once on a mid-range phone on 4G (< 100 KB JS, interactive < 3 s).
- Human runs the production migration; adds the lead and the 1–3 schools' coordinators and operators; PLAYBOOK §7 smoke test passes on production.
**Out of scope:** ops scripts, Lighthouse gate (v1.1) · **Data:** production DB, backup copy · **Risk:** high · **Depends:** MVP-15 · **Owner:** human (agent drafts RUNBOOK) · **Refs:** §7.4, §7.5, §8.3, §13, §14, §17

---

## v1.1 backlog (designed, not in the MVP)

Each item comes from ARCHITECTURE §1.1 and was a ticket in TICKETS v1.

| Item | ARCHITECTURE | Was |
|---|---|---|
| Diversion table, `/diversion` log, net margin UI | §1.1, §7.1, §9 | T44 |
| Cohort dashboard (`/dashboard`) | §1.1, §9, §9.2 | T50 |
| Charts (lazy-loaded Recharts) | §3, §14 | T51 |
| JSON export, diversion columns filled | §9.3 | T52, T53 |
| School profile editing (`/schools/:id/edit`) | §9 | T39 |
| `/sop` page and `docs/SOP.md` | §5, §9 | T07, T54 |
| `/admin/users` invite page | §8.3, §9 | T55 |
| Error-page polish and structured logs | §13 | T56 |
| Test-only sign-in + Playwright smoke | §8.4, §12, ADR-014 | T57, T58 |
| Lighthouse ≥ 85 CI gate | §14 | T59 |
| Ops scripts (`scripts/ops/`) | §7.5, §13 | T61 |
| METHODOLOGY.md, DATA-MODEL.md split-out | §0 | T05, T06 |
| Capstone package: data dictionary, diagrams, demo, paper corrections | §17, BRIEF v3 §8 | T70–T73 |

---

## Traceability

### Forward: ARCHITECTURE (MVP) → tickets

| ARCHITECTURE requirement | Ticket(s) |
|---|---|
| §0 Document ownership; brief, house rules, decisions | MVP-02 |
| §1.1 MVP scope (ADR-016) | MVP-02 |
| §2 Singapore region | MVP-01, MVP-04 |
| §3 TanStack Start, Tailwind, Vitest, ESLint | MVP-03 |
| §3 Neon + Drizzle | MVP-01, MVP-04, MVP-08 |
| §3 Neon Auth | MVP-10 |
| §3 Zod | MVP-07 |
| §3 GitHub Actions, Vercel | MVP-03, MVP-04 |
| §3 E2E: manual smoke test | MVP-16 |
| §4 Layer import rules | MVP-03 |
| §5 Repo layout; PR template | MVP-03 |
| §6.1 Branded grams/sen | MVP-05 |
| §6.1 kg → g at the edge | MVP-07 |
| §6.2 Metrics and economics functions | MVP-05 |
| §6.2 Methane, KPI, FWI, aggregate, resolveBaseline | MVP-06 |
| §6.2 `null` on divide-by-zero; constants argument | MVP-05, MVP-06 |
| §6.3 Constants, citations, CONSTANTS_VERSION | MVP-05 |
| §6.3 Version in export and dashboard footer | MVP-14, MVP-15 |
| §6.4 Domain fixtures + 100% coverage | MVP-07 |
| §6.4 Validation fixtures in schemas | MVP-07 |
| §7.1 MVP tables; audit_events on every write | MVP-08, MVP-10, MVP-12 |
| §7.2 Constraints | MVP-08 |
| §7.3 Snapshots | MVP-08, MVP-12 |
| §7.4 Migrations generated, never pushed; demo seed | MVP-08 |
| §7.4 Preview DB per PR | MVP-09 |
| §7.4 Production migration by a human | MVP-16 |
| §7.5 Rehearsed restore; weekly pg_dump by hand | MVP-16 |
| §8.1 Roles; invite-only, self sign-up off | MVP-10, MVP-11 |
| §8.2 Access pattern, scoped reads, 404; access tests | MVP-11 |
| §8.3 Seeded test users; production users via RUNBOOK | MVP-10, MVP-16 |
| §9 `/` | MVP-12, MVP-13 |
| §9 `/log`, `/log/:date` | MVP-13 |
| §9 `/schools`, `/schools/:id` | MVP-14 |
| §9 `/export` (CSV) | MVP-15 |
| §9.1 Save path, live preview, warnings, overwrite confirm, result card, ≤ 2 round-trips | MVP-12, MVP-13 |
| §9.2 Measured vs modelled, baseline label | MVP-14 |
| §9.3 CSV export, ExportRow, Σ g ÷ Σ enrolment-days | MVP-06, MVP-15 |
| §10 Validation layers | MVP-07, MVP-08, MVP-13 |
| §11 `.env.example`; agent on dev only; usage alerts | MVP-01, MVP-04 |
| §12 CI required; PR template; different-model review | MVP-03; every ticket (DoD) |
| §13 AppError; "Not saved…" message | MVP-10, MVP-13 |
| §13 Weekly audit-count query | MVP-16 |
| §14 360 px, 44 px, `t()` | MVP-12 |
| §14 `/log` speed checked once | MVP-16 |
| §15 HTTPS cookies; CSRF via server functions | MVP-10, MVP-12 |
| §16 ADR-001…016 recorded and gating ones accepted | MVP-02 |
| §17 Milestones | All |
| Items marked **(v1.1)** | *v1.1 backlog above* |
| §18 Not built | *No tickets by design* |

### Backward: tickets → ARCHITECTURE

| Ticket | Title | Refs |
|---|---|---|
| MVP-01 | Accounts and safety rules | §2, §11, ADR-011 |
| MVP-02 | One-page BRIEF, AGENTS.md, decisions | §0, §1.1, §16 |
| MVP-03 | Repo, CI, layer rules, PR template | §3, §4, §5, §12, ADR-001 |
| MVP-04 | Vercel production and Neon dev database | §2, §3, §7.4, §11, ADR-011 |
| MVP-05 | Engine A: units, constants, metrics, economics | §6.1, §6.2, §6.3, ADR-003, ADR-008 |
| MVP-06 | Engine B: methane, KPI, totals, baseline | §6.2, ADR-005, ADR-006, ADR-007, ADR-009, ADR-013 |
| MVP-07 | Known-answer tests and input checks | §6.4, §10, ADR-015 |
| MVP-08 | Tables, first migration, demo seed | §7.1, §7.2, §7.3, §7.4 |
| MVP-09 | A database copy for each preview | §7.4, §11 |
| MVP-10 | Sign-in, memberships, test users | §8.1, §8.3, §13, §15, ADR-002, ADR-010 |
| MVP-11 | Access checks and access tests | §8.1, §8.2 |
| MVP-12 | App shell and saving an audit | §7.3, §8.2, §9, §9.1, §14, §15 |
| MVP-13 | The /log form and result card | §9, §9.1, §10, §13, §14 |
| MVP-14 | School list and school dashboard | §6.2, §6.3, §9, §9.2, ADR-013 |
| MVP-15 | CSV export | §8.1, §9, §9.3, §6.3 |
| MVP-16 | RUNBOOK, restore, release, pilot users | §7.4, §7.5, §8.3, §13, §14, §17 |

### Alignment check (3 Dec 2026)

Checked by script against `ARCHITECTURE.md` v0.3:
- 16 tickets, each with a Refs line and a Depends line; no ticket depends on a later one.
- Every `§` and ADR cited exists in ARCHITECTURE; every ticket ID in ARCHITECTURE exists here.
- Every MVP requirement in ARCHITECTURE has a ticket; every v1.1 item is in the backlog; every ticket appears in the forward table.
- **Result: no gaps, no scope creep.**

**Still to do:** a different model reviews ARCHITECTURE v0.3 + this file: *"Find any MVP requirement without a ticket, and any ticket without a requirement."*
