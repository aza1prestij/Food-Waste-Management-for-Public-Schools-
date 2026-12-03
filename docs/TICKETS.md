# TICKETS.md — Build tickets for the Canteen Food Waste Platform

> **Status:** v1 · 3 Dec 2026 · aligned with `ARCHITECTURE.md` v0.2
> **Rule:** every ticket cites the section of its owner document (ARCHITECTURE §, ADR, or BRIEF for capstone deliverables). A ticket and ARCHITECTURE disagree → **fix ARCHITECTURE first**, then the ticket.
> **Size:** each ticket is under an hour of build time. The app works after every ticket.
> **Every ticket also meets the Definition of Done** in `PLAYBOOK.md` §6 (phone check, main + failure path tests, Zod on server, ownership check, polite errors, no secrets, different-model review, one idea per commit, fixture + citation for any formula, ARCHITECTURE updated if changed).

**Count: 55 tickets** — M0: 7 · M1: 15 · M2: 16 · M3: 13 · M4: 4. **Owner:** `agent` = built by the coding agent on a branch; `human` = you do it (credentials, decisions, domain content).

**Gates**
- T10 cannot start until **ADR-001 and ADR-002 are Accepted** (T04).
- T22 cannot freeze fixtures until **ADR-003 to ADR-009 are Accepted** (T04). T14–T21 can proceed meanwhile.
- T54 needs **T07** (SOP content checked).
- T62 needs **T60** (rehearsed restore) and **T61** (routine owners named).

---

## M0 — Decisions and docs

### T01 · Accounts and the five gates
**Outcome:** All accounts exist, secured, in Singapore, with spend alerts.
**Acceptance:**
- Password manager in use; 2FA on GitHub, Vercel, Neon.
- GitHub repo name reserved; Vercel team created; Neon project created in `aws-ap-southeast-1`.
- Usage alerts set on Vercel and Neon.
**Out of scope:** creating the repo contents (T10). · **Data:** none · **Risk:** low · **Depends:** — · **Owner:** human · **Refs:** §2, §11, ADR-011

### T02 · One-page BRIEF.md
**Outcome:** A one-page brief a non-technical reader understands.
**Acceptance:**
- Book template: named real user, problem, one checkable success sign.
- Every "Out" item has a reason and a revisit trigger (match ARCHITECTURE §18).
- 5–10 user stories; "never break" rules match ARCHITECTURE §7.2; "Done means" journey.
- Sceptical-reviewer prompt run; its questions answered.
**Out of scope:** formulas and tables (T05, T06). · **Data:** none · **Risk:** low · **Depends:** — · **Owner:** human + agent · **Refs:** §0

### T03 · AGENTS.md and CLAUDE.md
**Outcome:** House rules any agent reads first.
**Acceptance:**
- `AGENTS.md` contains the PLAYBOOK §6 rules, incl. "read the ticket and the ARCHITECTURE sections it cites" and "if they disagree, stop and say so".
- `CLAUDE.md` contains one line: "Read AGENTS.md".
**Out of scope:** — · **Data:** none · **Risk:** low · **Depends:** — · **Owner:** human + agent · **Refs:** §0, §11

### T04 · DECISIONS.md: ADR-001 to ADR-015
**Outcome:** Every decision recorded with context, decision, consequences, status.
**Acceptance:**
- ADR-001 (TanStack Start) and ADR-002 (Neon + Neon Auth) **Accepted** → unblocks T10.
- ADR-003 to ADR-009 **Accepted** → unblocks T22.
- ADR-013 plate-waste `null` rule explicitly confirmed; ADR-014, ADR-015 recorded as Accepted.
- ARCHITECTURE §16 status column matches.
**Out of scope:** — · **Data:** none · **Risk:** medium (blocks build) · **Depends:** — · **Owner:** human · **Refs:** §16

### T05 · METHODOLOGY.md
**Outcome:** The formula and constants spec lives in one place.
**Acceptance:**
- Every §6.2 function (incl. `resolveBaseline`) with formula, units and worked example.
- Every constant with citation (author, year, table/page) and `CONSTANTS_VERSION` policy.
- Both fixture tables (domain + schemas) as in §6.4.
- Cohort per-capita = Σ g ÷ Σ enrolment-days; measured vs modelled note; k = 0.078/yr disclaimer text.
- BRIEF v3 §6/§10 marked as replaced.
**Out of scope:** paper corrections (T73). · **Data:** none · **Risk:** low · **Depends:** T04 · **Owner:** agent + human review · **Refs:** §0, §6

### T06 · DATA-MODEL.md
**Outcome:** Field-level dictionary for tables and export.
**Acceptance:**
- Every column: type, unit (g / sen), nullable, constraint — identical to §7.1–7.2.
- Roles grid (§8.1); export dictionary (§9.3) incl. `baseline_source`, `constants_version`, `generated_at`.
- Statement: no student-level data (§15).
- BRIEF v3 §7 marked as replaced.
**Out of scope:** writing `schema.ts` (T30, T31). · **Data:** none · **Risk:** low · **Depends:** T04 · **Owner:** agent + human review · **Refs:** §0, §7, §8.1, §9.3, §15

### T07 · SOP.md (weighing protocol content)
**Outcome:** The protocol text the `/sop` page will show.
**Acceptance:**
- Hulu Selangor weighing steps; stream separation (pre vs post, categories); portion right-sizing (primary vs secondary); Act 672 categories labelled mandatory/voluntary by state.
- A printable paper weighing sheet (offline fallback, ADR-012).
- **Checked and signed off** by someone who has run the protocol.
**Out of scope:** rendering (T54). · **Data:** none · **Risk:** medium (domain accuracy) · **Depends:** — · **Owner:** human · **Refs:** §5, §9, §14, ADR-012

---

## M1 — Repo, engine, skeleton

### T10 · Scaffold the repo
**Outcome:** A running TanStack Start app with the agreed tooling and folder skeleton.
**Acceptance:**
- TanStack Start + React, `strict: true`, Tailwind, Vitest, ESLint.
- Empty folders per §5 (`src/domain`, `schemas`, `db`, `server`, `routes`, `components`, `docs`, `scripts/ops`, `e2e`).
- Scripts: `typecheck`, `lint`, `test`, `build`, `dev`. `.env.local` git-ignored.
- Hello page renders locally. Starter choice (Simple Shop stripped vs blank) recorded in the PR.
**Out of scope:** DB, auth. · **Data:** none · **Risk:** low · **Depends:** T01, T04 (ADR-001/002) · **Owner:** agent · **Refs:** §3, §5, ADR-001

### T11 · CI, branch protection, PR template
**Outcome:** Nothing merges to `main` without passing checks and a filled PR template.
**Acceptance:**
- GitHub Actions on PR: `tsc --noEmit`, ESLint, Vitest, build.
- Branch protection: checks required; squash-merge only.
- `.github/pull_request_template.md` with: ticket ID · Preview link · architecture refs · "Changes architecture? → ARCHITECTURE.md updated" · "New formula/constant? → fixture + citation" · different-model review done.
**Out of scope:** Playwright job (T58). · **Data:** none · **Risk:** low · **Depends:** T10 · **Owner:** agent (+ human for repo settings) · **Refs:** §12

### T12 · Layer import rules
**Outcome:** Wrong-layer imports fail CI.
**Acceptance:**
- ESLint `no-restricted-imports` per folder exactly as the §4 table.
- `src/domain` also bans `process.env` and `Date.now()`.
- A test (or lint fixture) proves a domain→zod import and a route→db import both fail.
**Out of scope:** — · **Data:** none · **Risk:** low · **Depends:** T11 · **Owner:** agent · **Refs:** §4

### T13 · Vercel project, production hello page, .env.example
**Outcome:** Preview per PR and a live production URL.
**Acceptance:**
- Vercel project linked to GitHub; functions in `sin1`.
- Preview deploy on every PR; production deploy from `main` shows the hello page over HTTPS.
- `.env.example` lists names only, incl. `E2E_AUTH_SECRET` marked "Local + Preview only".
**Out of scope:** DB env vars (T24, T33). · **Data:** none · **Risk:** low · **Depends:** T11 · **Owner:** agent + human (Vercel settings) · **Refs:** §2, §11, §12, ADR-011

### T14 · Units: grams and sen
**Outcome:** Branded `Grams` and `Sen` types make unit mix-ups a compile error.
**Acceptance:**
- `kgToGrams` uses `Math.round(kg * 1000)`; `rmToSen`; display helpers back to kg / RM.
- Type test: passing a plain `number` where `Grams` is expected fails to compile.
- Tests for rounding edge cases (e.g. 0.0005 kg, 1.2345 kg).
**Out of scope:** Zod parsing (T23). · **Data:** none · **Risk:** low · **Depends:** T10 · **Owner:** agent · **Refs:** §6.1, ADR-003

### T15 · Constants with citations and version
**Outcome:** One frozen constants object, every value cited.
**Acceptance:**
- All constants from BRIEF v3 §6.2 with a citation comment each.
- `CONSTANTS_VERSION` exported; a `Constants` type for overrides.
- `ACT_672_STATES` flagged "verify against SWCorp before release".
**Out of scope:** — · **Data:** none · **Risk:** low · **Depends:** T14 · **Owner:** agent · **Refs:** §6.3, ADR-005, ADR-006

### T16 · Metrics: per capita, per portion, input loss, annualise
**Outcome:** The core SDG 12.3.1(b) ratios.
**Acceptance:**
- `perCapita`, `perPortion`, `inputLossRatio`, `annualisePerStudent` as in §6.2.
- Return `null` on zero enrolment / portions / missing input; never `NaN` or `Infinity`.
- Optional `constants` argument; 100% line coverage.
**Out of scope:** — · **Data:** none · **Risk:** low · **Depends:** T15 · **Owner:** agent · **Refs:** §6.2

### T17 · Economics: RM loss, diversion rate, compost yield, net margin
**Outcome:** Money and recovery figures.
**Acceptance:**
- `economicLoss` (sen/day, sen/yr), `diversionRate`, `compostYield`, `netMargin` as in §6.2.
- Per-school annual RM uses cohort RM/day ÷ 10 × 190 logic (ADR-008).
- `null` on divide-by-zero; 100% coverage.
**Out of scope:** — · **Data:** none · **Risk:** low · **Depends:** T15 · **Owner:** agent · **Refs:** §6.2, ADR-008

### T18 · Methane: potential, avoided, CO₂e
**Outcome:** Theoretical methane figures, clearly modelled.
**Acceptance:**
- `methanePotential` counts **landfill-pathway grams only** (ADR-009); `methaneAvoided` counts aerobic diversion.
- CO₂e with `GWP_CH4 = 25` (ADR-006); `days` overridable (190 default, 365 for traceability, ADR-005).
- No 0.53 m³ constant anywhere (ADR-007). 100% coverage.
**Out of scope:** first-order decay (§18). · **Data:** none · **Risk:** medium (headline numbers) · **Depends:** T15 · **Owner:** agent · **Refs:** §6.2, ADR-005, ADR-006, ADR-007, ADR-009

### T19 · KPI, FWI index, Act 672 flag, formatting
**Outcome:** Progress metrics and safe display formatting.
**Acceptance:**
- `kpiProgress`, `fwiIndex` (baseline = 100); `act672(state)`; `format` renders `null` as "—", kg 3 d.p., RM 2 d.p., % 1 d.p.
- `kpiProgress` accepts `null` baseline and returns `null`.
- 100% coverage.
**Out of scope:** choosing the baseline (T21). · **Data:** none · **Risk:** low · **Depends:** T15 · **Owner:** agent · **Refs:** §6.2, §6.1, §9.2

### T20 · Aggregate: periods and cohorts
**Outcome:** Operating-day averages, sums and composition.
**Acceptance:**
- Averages per **operating day with data** (no streaks).
- Cohort per-capita = **Σ g ÷ Σ enrolment-days** (uses each audit's snapshot), not mean of school means — tested with an unequal-size example.
- Composition shares for staple/veg/protein/other.
**Out of scope:** — · **Data:** none · **Risk:** medium · **Depends:** T16, T17, T18 · **Owner:** agent · **Refs:** §6.2, §9.3

### T21 · Baseline resolver (ADR-013)
**Outcome:** Each school is compared with the right baseline.
**Acceptance:**
- `resolveBaseline` returns `{ total, post, source, days }`.
- ≥ 10 operating days in baseline period → school's own (total and post); `source = 'school'`.
- < 10 → total = 12.2 g reference, post = `null`; `source = 'reference'`.
- Tests at exactly 9 and 10 days.
**Out of scope:** UI labels (T45, T50). · **Data:** none · **Risk:** medium · **Depends:** T20 · **Owner:** agent · **Refs:** §6.2, ADR-013

### T22 · Freeze formula fixtures and coverage gate
**Outcome:** The paper's numbers are locked into CI.
**Acceptance:**
- `src/domain/fixtures.test.ts` contains every row of the §6.4 domain table (RM 1.93, RM 3,719.82, 0.6015 m³, 3.94 t @365, 2.05 t @190, 2.318 kg, Bangi 38.7% / RM1,315, baseline 9 vs 10).
- CI enforces 100% line coverage on `src/domain`.
**Out of scope:** validation fixtures (T23). · **Data:** none · **Risk:** low · **Depends:** T21, T04 (ADR-003…009) · **Owner:** agent · **Refs:** §6.4, ADR-005, ADR-006, ADR-007, ADR-008, ADR-009

### T23 · Zod schemas and validation fixtures
**Outcome:** One schema per input, shared by client and server; kg converted to grams at the edge.
**Acceptance:**
- Schemas: school, audit, diversion, export row, user/invite.
- Audit schema parses kg → `Grams`; rejects negative, > 500 kg/stream, categories > plate total, future date; enrolment > 0.
- `src/schemas/fixtures.test.ts` holds the validation fixtures (ADR-015).
**Out of scope:** soft warnings (UI, T41). · **Data:** none · **Risk:** low · **Depends:** T14 · **Owner:** agent · **Refs:** §6.4, §10, ADR-015

### T24 · Neon dev branch and Drizzle client
**Outcome:** The server can talk to the dev database; the browser cannot.
**Acceptance:**
- `drizzle.config.ts`; `src/db/client.ts` (pooled, server-only import).
- A server-only health check route runs `select 1` on dev.
- Agent uses the **dev** branch connection string only; values live in `.env.local`.
**Out of scope:** tables (T30). · **Data:** none · **Risk:** low · **Depends:** T13 · **Owner:** agent + human (credentials) · **Refs:** §3, §7.4, §11

---

## M2 — Core flows on Preview

### T30 · Tables: cohorts and schools
**Outcome:** First reviewed migration.
**Acceptance:**
- `cohorts`, `schools` in `schema.ts` with `enrolment > 0`, FK `ON DELETE RESTRICT`, level/recovery enums.
- `npm run db:generate` → SQL file committed; **never `push`**.
- Applied to dev.
**Out of scope:** audits. · **Data:** cohorts, schools · **Risk:** low · **Depends:** T24, T06 · **Owner:** agent · **Refs:** §7.1, §7.2, §7.4

### T31 · Tables: audits, diversion, memberships, audit_events
**Outcome:** The full data model with "never break" rules in the database.
**Acceptance:**
- All §7.1 columns incl. `enrolment_snapshot`, `portions_snapshot`.
- Every §7.2 constraint, incl. `UNIQUE(school_id, audit_date)`, gram caps, category-sum check, pathway enum, diversion period and output checks.
- A test inserts one violating row per constraint and expects failure.
**Out of scope:** — · **Data:** waste_audits, diversion_logs, memberships, audit_events · **Risk:** medium · **Depends:** T30 · **Owner:** agent · **Refs:** §7.1, §7.2, §7.3

### T32 · Seed: 10 demo schools
**Outcome:** Realistic data matching the Hulu Selangor baseline.
**Acceptance:**
- One cohort, 10 schools, ~20 operating days of audits each.
- Test: cohort averages **101.3 kg/day** and **12.2 g/student/day** (± tolerance).
- Seed is idempotent; refuses to run when `VERCEL_ENV=production`.
**Out of scope:** users (T36). · **Data:** all tables except memberships · **Risk:** low · **Depends:** T31, T20 · **Owner:** agent · **Refs:** §7.4, §5

### T33 · Preview database per PR
**Outcome:** Every Preview has its own migrated and seeded Neon branch.
**Acceptance:**
- Vercel–Neon integration creates a branch per preview.
- Build step runs migrations + seed on preview only.
- Verified on a test PR: preview shows seeded data; dev untouched.
**Out of scope:** production migration (T62). · **Data:** preview branches · **Risk:** medium · **Depends:** T32 · **Owner:** agent + human (integration) · **Refs:** §7.4, §11

### T34 · Sign-in with Neon Auth and typed errors
**Outcome:** Users sign in by magic link; no one can sign themselves up.
**Acceptance:**
- Magic-link sign-in and sign-out; secure `HttpOnly` `SameSite=Lax` cookies.
- **Self sign-up switched off** (ADR-010); test confirms.
- `requireSession()` → 401; `AppError` types → status codes + polite messages (§13).
**Out of scope:** roles (T35), invites (T55). · **Data:** Neon Auth users · **Risk:** medium · **Depends:** T33 · **Owner:** agent · **Refs:** §8.1, §13, §15, ADR-002, ADR-010

### T35 · Roles, sessions and scoped queries
**Outcome:** Every read and write is limited to the user's school(s) or cohort.
**Acceptance:**
- `auth.ts` returns `{ userId, role, schoolIds, cohortId }` from `memberships`.
- `assertCanRead/WriteSchool`; query helpers take the session and add the scope filter. No unscoped read helper exists.
- Other school's record → **404**, not 403.
**Out of scope:** full test matrix (T37). · **Data:** memberships (read) · **Risk:** high (privacy) · **Depends:** T34 · **Owner:** agent · **Refs:** §8.1, §8.2

### T36 · Seed test users per role (account bootstrap)
**Outcome:** Dev and every preview have a lead, a coordinator and a field user.
**Acceptance:**
- `npm run db:seed-users` creates the three users (fixed test emails) + memberships in the demo cohort; runs with the preview seed.
- **Refuses to run when `VERCEL_ENV=production`** (test).
- RUNBOOK draft gains a "first production lead" section (completed in T60).
**Out of scope:** invites (T55). · **Data:** Neon Auth users, memberships, audit_events · **Risk:** medium · **Depends:** T35 · **Owner:** agent · **Refs:** §8.3, §7.4

### T37 · Access-rule test suite
**Outcome:** Privacy is proven, not assumed.
**Acceptance:**
- For every table × role: one allowed case and one denied case.
- Cross-school read returns 404; write to another school is refused.
- Runs in CI.
**Out of scope:** — · **Data:** test DB · **Risk:** high (privacy) · **Depends:** T36 · **Owner:** agent · **Refs:** §8.2

### T38 · App shell, role-aware home, t() helper
**Outcome:** Signed-in users land on a home page that fits their role.
**Acceptance:**
- Layout and navigation per role; tested at 360 px; tap targets ≥ 44 px.
- `/` shows a "Log today" button (field, coordinator). Latest result comes in T42.
- All strings via `t()` with `en` file.
**Out of scope:** `ms` translations. · **Data:** none · **Risk:** low · **Depends:** T35 · **Owner:** agent · **Refs:** §9, §14

### T39 · Schools list and profile
**Outcome:** Coordinators edit their school; leads see all schools.
**Acceptance:**
- `/schools` (lead: cohort; coordinator: own); `/schools/:id` profile edit for coordinator.
- Act 672 flag derived from state; editing enrolment does **not** change past audits (snapshot test).
- Every edit writes `audit_events` in the same transaction.
**Out of scope:** dashboard (T45). · **Data:** schools, audit_events · **Risk:** low · **Depends:** T38 · **Owner:** agent · **Refs:** §7.1, §7.3, §8.1, §9

### T40 · Save an audit (server)
**Outcome:** `logAudit` follows the four-line access pattern and saves atomically.
**Acceptance:**
- session → Zod parse → `assertCanWriteSchool` → service.
- Writes `enrolment_snapshot` and `portions_snapshot` from the registry (or per-day override).
- Upsert on (school, date); `audit_events` row in the same transaction; returns the computed result.
- Mutations only via server functions (CSRF, §15).
**Out of scope:** form UI (T41). · **Data:** waste_audits, audit_events · **Risk:** high (critical path) · **Depends:** T37, T23 · **Owner:** agent · **Refs:** §8.2, §9.1, §7.3, §15

### T41 · /log form
**Outcome:** An operator logs a day in under 60 seconds on a phone.
**Acceptance:**
- School + today pre-selected; enrolment and portions pre-filled; kg inputs with `inputmode="decimal"` and visible kg suffix.
- Live g/student and g/portion preview with no network call.
- Soft warnings: > 50 kg/stream; g/student > 10× baseline ("Did you mean grams?").
- Failed save → "Not saved. Your numbers are still here. Try again." and form state kept.
- ≤ 2 round-trips to the result.
**Out of scope:** result card (T42). · **Data:** none new · **Risk:** medium · **Depends:** T40 · **Owner:** agent · **Refs:** §9.1, §10, §13, §14

### T42 · Result card (and latest result on home)
**Outcome:** The operator sees what the day's waste means.
**Acceptance:**
- g/student · g/portion · % input lost · RM lost · CH₄ potential labelled "theoretical".
- `null` values shown as "—".
- `/` shows the latest result for the user's school.
**Out of scope:** — · **Data:** read only · **Risk:** low · **Depends:** T41 · **Owner:** agent · **Refs:** §9, §9.1

### T43 · Edit an earlier day
**Outcome:** Mistakes and paper-sheet days can be entered later.
**Acceptance:**
- `/log/:date` loads an existing day; save requires an explicit overwrite confirm.
- Past dates allowed; future dates rejected.
- `audit_events` records before/after.
**Out of scope:** — · **Data:** waste_audits, audit_events · **Risk:** low · **Depends:** T42 · **Owner:** agent · **Refs:** §9, §9.1, §14

### T44 · /diversion log and net margin
**Outcome:** Schools record compost/BSFL periods and see their economics.
**Acceptance:**
- `logDiversion` service with the four-line pattern; period, method, diverted, output, sold, price, cost.
- Shows compost yield and net margin; period and output checks enforced.
- `audit_events` row in the same transaction.
**Out of scope:** marketplace (§18). · **Data:** diversion_logs, audit_events · **Risk:** low · **Depends:** T37, T23 · **Owner:** agent · **Refs:** §6.2, §7.1, §8.2, §9

### T45 · Per-school dashboard
**Outcome:** A coordinator sees this term vs baseline on one screen.
**Acceptance:**
- `/schools/:id` metrics: kg/day, g/student, g/portion, RM, diversion rate, simple trend (table/text).
- Baseline label shows `school` or `reference` (ADR-013); plate-waste KPI shows "needs 10 baseline days" when `null`.
- Measured and modelled metrics in **separate cards**; modelled card carries the disclaimer.
- `CONSTANTS_VERSION` in footer.
**Out of scope:** charts (T51), cohort view (T50). · **Data:** read only · **Risk:** medium · **Depends:** T42, T21 · **Owner:** agent · **Refs:** §9.2, §6.2, §6.3, ADR-013

---

## M3 — Pilot-ready

### T50 · Cohort dashboard
**Outcome:** The programme lead sees the cohort against KPIs.
**Acceptance:**
- `/dashboard` (lead only): cohort per-capita (Σ g ÷ Σ enrolment-days), FWI index, 20% and 50% KPI progress, school comparison table.
- Baseline source labelled per school; measured vs modelled separation; `CONSTANTS_VERSION` footer.
**Out of scope:** charts (T51). · **Data:** read only · **Risk:** medium · **Depends:** T45 · **Owner:** agent · **Refs:** §9, §9.2, §6.2

### T51 · Charts (lazy-loaded)
**Outcome:** Trends are visible without slowing `/log`.
**Acceptance:**
- Recharts loaded only on dashboard routes; `/log` bundle unchanged (checked).
- Accessible palette; every chart value also available as text.
**Out of scope:** — · **Data:** read only · **Risk:** low · **Depends:** T50 · **Owner:** agent · **Refs:** §3, §9.2, §14

### T52 · Export service
**Outcome:** A validated FWI Level 2 dataset.
**Acceptance:**
- `buildExport(session, scope, period)` → scoped query → aggregate per school → `ExportRow` parse.
- Columns per §9.3 incl. `baseline_source`, `constants_version`, `generated_at`.
- Vitest snapshot test on seeded data.
**Out of scope:** download UI (T53). · **Data:** read only · **Risk:** medium · **Depends:** T50, T23 · **Owner:** agent · **Refs:** §9.3, §6.3

### T53 · /export page
**Outcome:** One-click CSV or JSON download, scoped by role.
**Acceptance:**
- CSV is UTF-8 with BOM (opens correctly in Excel); JSON matches the same schema.
- Coordinator: own school only; lead: cohort. Field: no access (404).
**Out of scope:** — · **Data:** read only · **Risk:** low · **Depends:** T52 · **Owner:** agent · **Refs:** §9, §9.3, §8.1

### T54 · /sop page
**Outcome:** The protocol is on every phone.
**Acceptance:**
- Renders `docs/SOP.md` (from T07) for all roles; readable at 360 px.
- Act 672 segregation labelled mandatory/voluntary using the school's state.
- Paper sheet printable.
**Out of scope:** editing SOP in-app. · **Data:** none · **Risk:** low · **Depends:** T07, T38 · **Owner:** agent · **Refs:** §9, §5, §14

### T55 · /admin/users: invite and assign
**Outcome:** The lead adds people without a developer.
**Acceptance:**
- Lead invites by email and assigns role + school; invite sends a magic link.
- Change role/school; every change writes `audit_events`.
- Non-leads get 404.
**Out of scope:** self sign-up (never). · **Data:** Neon Auth users, memberships, audit_events · **Risk:** medium · **Depends:** T37 · **Owner:** agent · **Refs:** §8.1, §9, ADR-010

### T56 · Error pages and structured logs
**Outcome:** Failures are polite on screen and visible in logs.
**Acceptance:**
- Friendly 404 for unknown URLs; generic error page with no stack trace.
- JSON logs: route, hashed userId, schoolId, outcome, ms.
- A deliberate error appears in Vercel logs (smoke step 6).
**Out of scope:** Sentry (optional, not ticketed). · **Data:** none · **Risk:** low · **Depends:** T38 · **Owner:** agent · **Refs:** §13

### T57 · Test-only sign-in (preview and dev)
**Outcome:** Playwright can sign in without clicking an email.
**Acceptance:**
- `src/server/test-auth.ts` issues a session for a **seeded test user only**, when `VERCEL_ENV ≠ production` **and** the `E2E_AUTH_SECRET` header matches.
- Module **throws at import in production** — unit test proves it.
- `E2E_AUTH_SECRET` set in Vercel Preview + local only; confirmed absent from Production.
**Out of scope:** — · **Data:** sessions · **Risk:** high (security) · **Depends:** T36 · **Owner:** agent + human (env var) · **Refs:** §8.4, §11, §15, ADR-014

### T58 · Playwright smoke in CI
**Outcome:** The critical path is checked on every preview.
**Acceptance:**
- Sign in (T57) → log an audit → result card shows expected g/student, RM, CH₄ for a known input.
- Coordinator A opening school B's URL gets 404.
- Runs against the preview URL; required check.
**Out of scope:** full UI test suite. · **Data:** preview DB · **Risk:** medium · **Depends:** T57, T42 · **Owner:** agent · **Refs:** §3, §12

### T59 · Performance and phone pass
**Outcome:** `/log` is fast on a mid-range Android on 4G.
**Acceptance:**
- `/log` JS < 100 KB gzipped (measured in PR); Lighthouse mobile ≥ 85.
- ≤ 2 round-trips open → result; 360 px layout; tap targets ≥ 44 px.
**Out of scope:** offline mode (ADR-012). · **Data:** none · **Risk:** medium · **Depends:** T51, T58 · **Owner:** agent · **Refs:** §14, §9.1

### T60 · RUNBOOK, backup and rehearsed restore
**Outcome:** We can recover before we have anything to lose.
**Acceptance:**
- `RUNBOOK.md`: deploy, migrate (branch → rehearse → dump → apply → keep branch), backup, restore, first production lead (§8.3).
- One `pg_dump` taken and **restored into a scratch branch**; main journey checked on it.
**Out of scope:** weekly schedule (T61). · **Data:** backup copy · **Risk:** high · **Depends:** T36 · **Owner:** human (agent drafts RUNBOOK) · **Refs:** §7.4, §7.5, §8.3

### T61 · Pilot routines: weekly backup and coverage check
**Outcome:** Silent data loss is caught within a week.
**Acceptance:**
- `scripts/ops/audit-coverage`: audits per school vs expected operating days; lists gaps.
- Weekly `pg_dump` helper in `scripts/ops/`.
- RUNBOOK names the **owner** and **calendar slot** for both routines.
**Out of scope:** automated cron (§18). · **Data:** read only + backup copy · **Risk:** medium · **Depends:** T60 · **Owner:** agent (scripts) + human (owner) · **Refs:** §7.5, §13, §18

### T62 · First production migration, release and first lead
**Outcome:** The pilot can start.
**Acceptance:**
- Human runs production migrations per RUNBOOK (agent never sees prod credentials).
- First lead created per RUNBOOK §8.3 step; lead invites one real coordinator.
- Smoke test (PLAYBOOK §7) passes on production; ADR-011 region confirmed.
**Out of scope:** — · **Data:** production DB · **Risk:** high · **Depends:** T59, T60, T61 · **Owner:** human · **Refs:** §7.4, §8.3, §11, §17

---

## M4 — Capstone package

### T70 · Final data dictionary
**Outcome:** DATA-MODEL.md matches the shipped schema exactly.
**Acceptance:** generated or checked against `schema.ts` and `ExportRow`; differences fixed. · **Depends:** T62 · **Owner:** agent + human · **Risk:** low · **Data:** none · **Out of scope:** — · **Refs:** §17, §0

### T71 · Architecture and methodology diagrams
**Outcome:** Figures ready for the paper.
**Acceptance:** system, layers, data model and formula-flow diagrams exported; consistent with ARCHITECTURE v-final. · **Depends:** T62 · **Owner:** agent + human · **Risk:** low · **Data:** none · **Out of scope:** — · **Refs:** §17

### T72 · Demo walkthrough
**Outcome:** A short recorded journey for examiners.
**Acceptance:** log → result → dashboard → export on a phone, using seeded data. · **Depends:** T62 · **Owner:** human · **Risk:** low · **Data:** preview DB · **Out of scope:** — · **Refs:** BRIEF v3 §8 (M4)

### T73 · Paper corrections
**Outcome:** The framework paper matches the engine.
**Acceptance:** ADR-005 (3.9 t → 365-day basis explained / 2.05 t at 190 d), ADR-007 (0.53 m³ removed), ADR-008 (RM formula ÷ 10) applied to the paper. · **Depends:** T04 · **Owner:** human · **Risk:** medium (academic accuracy) · **Data:** none · **Out of scope:** — · **Refs:** BRIEF v3 §6.1, §8 (M4), ADR-005, ADR-007, ADR-008

---

## Traceability

### Forward: ARCHITECTURE → tickets (no requirement without a ticket)

| ARCHITECTURE requirement | Ticket(s) |
|---|---|
| §0 Document ownership; split docs | T02, T03, T05, T06 |
| §1 Log daily waste | T40, T41, T42, T43 |
| §1 Log diversion | T44 |
| §1 See metrics vs baseline/KPIs | T45, T50 |
| §1 Export FWI Level 2 | T52, T53 |
| §2 Singapore region (Vercel + Neon) | T01, T13, T62 |
| §3 TanStack Start, Tailwind, Vitest | T10 |
| §3 Zod | T23 |
| §3 Neon + Drizzle | T01, T24, T30 |
| §3 Neon Auth | T34 |
| §3 Recharts lazy-loaded | T51 |
| §3 Playwright | T58 |
| §3 GitHub Actions | T11 |
| §3 Vercel hosting | T13 |
| §3 Errors → Vercel logs | T56 |
| §4 Layer import rules enforced in CI | T12 |
| §5 Repo layout / skeleton | T10 |
| §5 PR template | T11 |
| §5 SOP.md written + checked | T07 |
| §5 scripts/ops | T61 |
| §5 RUNBOOK.md | T60 |
| §6.1 Branded grams/sen | T14 |
| §6.1 kg → g at the edge | T23 |
| §6.2 perCapita, perPortion, inputLossRatio, annualise | T16 |
| §6.2 economicLoss, diversionRate, compostYield, netMargin | T17 |
| §6.2 methanePotential, methaneAvoided, CO₂e | T18 |
| §6.2 kpiProgress, fwiIndex | T19 |
| §6.2 aggregate | T20 |
| §6.2 resolveBaseline (ADR-013) | T21 |
| §6.2 `null` on divide-by-zero; optional constants arg | T16, T17, T18, T19 |
| §6.3 Constants + citations + CONSTANTS_VERSION | T15 |
| §6.3 Version in exports | T52 |
| §6.3 Version in dashboard footer | T45, T50 |
| §6.4 Domain fixtures + 100% coverage | T22 |
| §6.4 Validation fixtures in schemas | T23 |
| §7.1 Tables | T30, T31 |
| §7.1 audit_events on every write | T31, T39, T40, T43, T44, T55 |
| §7.2 Constraints | T30, T31 |
| §7.3 Snapshots | T31, T39, T40 |
| §7.4 Generate migrations, never push | T30 |
| §7.4 Seed: 10 demo schools matching Hulu Selangor | T32 |
| §7.4 Preview branch per PR, seeded | T33, T36 |
| §7.4 Production migration by a human | T60, T62 |
| §7.5 Rehearsed restore | T60 |
| §7.5 Weekly pg_dump routine | T61 |
| §8.1 Roles | T35 |
| §8.1 Invite-only, self sign-up off | T34, T55 |
| §8.2 Access pattern, scoped reads, 404 | T35 |
| §8.2 Access test suite | T37 |
| §8.3 Seeded test users (non-prod) | T36 |
| §8.3 First production lead | T60, T62 |
| §8.4 Test-only sign-in | T57 |
| §9 `/` | T38, T42 |
| §9 `/log` | T41, T42 |
| §9 `/log/:date` | T43 |
| §9 `/diversion` | T44 |
| §9 `/schools`, `/schools/:id` | T39, T45 |
| §9 `/dashboard` | T50 |
| §9 `/export` | T53 |
| §9 `/sop` | T54 |
| §9 `/admin/users` | T55 |
| §9.1 Live preview + soft warnings | T41 |
| §9.1 Upsert + overwrite confirm | T40, T43 |
| §9.1 Result card | T42 |
| §9.1 ≤ 2 round-trips | T41, T59 |
| §9.2 Measured vs modelled cards, baseline label | T45, T50 |
| §9.3 Export: ExportRow, CSV BOM, JSON, snapshot test | T52, T53 |
| §9.3 Cohort per-capita Σ g ÷ Σ enrolment-days | T20, T50 |
| §10 Validation layers | T23, T31, T41 |
| §11 .env.example names only | T13 |
| §11 Agent on dev branch only | T24 |
| §11 Usage alerts | T01 |
| §11 E2E_AUTH_SECRET Local + Preview only | T57 |
| §12 CI checks required | T11 |
| §12 Playwright on preview | T58 |
| §12 Different-model review | Every ticket (Definition of Done) |
| §13 Typed AppError | T34 |
| §13 "Not saved…" message, no empty catch | T41 |
| §13 Structured logs | T56 |
| §13 Weekly coverage check | T61 |
| §14 /log budget, Lighthouse ≥ 85 | T59 |
| §14 360 px, 44 px taps | T38, T41, T59 |
| §14 t() helper | T38 |
| §14 Offline: paper fallback | T07, T54 |
| §15 No student-level data | T06, T30 |
| §15 HTTPS, secure cookies | T13, T34 |
| §15 CSRF: mutations via server functions | T40 |
| §15 Test sign-in impossible in production | T57 |
| §16 ADR-001…015 recorded | T04 |
| §17 M4 diagrams, data dictionary | T70, T71 |
| §3 Sentry (optional) | *Not ticketed by design — add a ticket only if Vercel logs prove insufficient* |
| §18 Not built | *No tickets by design* |

**Forward result:** every requirement has at least one ticket, except the two marked "by design".

### Backward: tickets → owner document

Every ticket card above has a **Refs** line. The table below lists them in one place.

| Ticket | Title | Refs |
|---|---|---|
| T01 | Accounts and the five gates | §2, §11, ADR-011 |
| T02 | One-page BRIEF.md | §0 |
| T03 | AGENTS.md and CLAUDE.md | §0, §11 |
| T04 | DECISIONS.md: ADR-001 to ADR-015 | §16 |
| T05 | METHODOLOGY.md | §0, §6 |
| T06 | DATA-MODEL.md | §0, §7, §8.1, §9.3, §15 |
| T07 | SOP.md (weighing protocol content) | §5, §9, §14, ADR-012 |
| T10 | Scaffold the repo | §3, §5, ADR-001 |
| T11 | CI, branch protection, PR template | §12 |
| T12 | Layer import rules | §4 |
| T13 | Vercel project, production hello page, .env.example | §2, §11, §12, ADR-011 |
| T14 | Units: grams and sen | §6.1, ADR-003 |
| T15 | Constants with citations and version | §6.3, ADR-005, ADR-006 |
| T16 | Metrics: per capita, per portion, input loss, annualise | §6.2 |
| T17 | Economics: RM loss, diversion rate, compost yield, net margin | §6.2, ADR-008 |
| T18 | Methane: potential, avoided, CO₂e | §6.2, ADR-005, ADR-006, ADR-007, ADR-009 |
| T19 | KPI, FWI index, Act 672 flag, formatting | §6.2, §6.1, §9.2 |
| T20 | Aggregate: periods and cohorts | §6.2, §9.3 |
| T21 | Baseline resolver (ADR-013) | §6.2, ADR-013 |
| T22 | Freeze formula fixtures and coverage gate | §6.4, ADR-005, ADR-006, ADR-007, ADR-008, ADR-009 |
| T23 | Zod schemas and validation fixtures | §6.4, §10, ADR-015 |
| T24 | Neon dev branch and Drizzle client | §3, §7.4, §11 |
| T30 | Tables: cohorts and schools | §7.1, §7.2, §7.4 |
| T31 | Tables: audits, diversion, memberships, audit_events | §7.1, §7.2, §7.3 |
| T32 | Seed: 10 demo schools | §7.4, §5 |
| T33 | Preview database per PR | §7.4, §11 |
| T34 | Sign-in with Neon Auth and typed errors | §8.1, §13, §15, ADR-002, ADR-010 |
| T35 | Roles, sessions and scoped queries | §8.1, §8.2 |
| T36 | Seed test users per role (account bootstrap) | §8.3, §7.4 |
| T37 | Access-rule test suite | §8.2 |
| T38 | App shell, role-aware home, t() helper | §9, §14 |
| T39 | Schools list and profile | §7.1, §7.3, §8.1, §9 |
| T40 | Save an audit (server) | §8.2, §9.1, §7.3, §15 |
| T41 | /log form | §9.1, §10, §13, §14 |
| T42 | Result card (and latest result on home) | §9, §9.1 |
| T43 | Edit an earlier day | §9, §9.1, §14 |
| T44 | /diversion log and net margin | §6.2, §7.1, §8.2, §9 |
| T45 | Per-school dashboard | §9.2, §6.2, §6.3, ADR-013 |
| T50 | Cohort dashboard | §9, §9.2, §6.2 |
| T51 | Charts (lazy-loaded) | §3, §9.2, §14 |
| T52 | Export service | §9.3, §6.3 |
| T53 | /export page | §9, §9.3, §8.1 |
| T54 | /sop page | §9, §5, §14 |
| T55 | /admin/users: invite and assign | §8.1, §9, ADR-010 |
| T56 | Error pages and structured logs | §13 |
| T57 | Test-only sign-in (preview and dev) | §8.4, §11, §15, ADR-014 |
| T58 | Playwright smoke in CI | §3, §12 |
| T59 | Performance and phone pass | §14, §9.1 |
| T60 | RUNBOOK, backup and rehearsed restore | §7.4, §7.5, §8.3 |
| T61 | Pilot routines: weekly backup and coverage check | §7.5, §13, §18 |
| T62 | First production migration, release and first lead | §7.4, §8.3, §11, §17 |
| T70 | Final data dictionary | §17, §0 |
| T71 | Architecture and methodology diagrams | §17 |
| T72 | Demo walkthrough | BRIEF v3 §8 (M4) |
| T73 | Paper corrections | BRIEF v3 §6.1, §8 (M4), ADR-005, ADR-007, ADR-008 |

### Alignment check (3 Dec 2026)

Checked by script against `ARCHITECTURE.md` v0.2:
- 55 tickets, every one with a Refs line and a Depends line.
- Every `§` cited by a build ticket exists as a heading in ARCHITECTURE; every ADR cited exists in the §16 index.
- No ticket depends on a later ticket.
- Every ticket ID in the forward table exists; every ticket ID mentioned in ARCHITECTURE exists.
- Tickets not in the forward table: **T72, T73**. Both are capstone deliverables owned by BRIEF (cited as such), so this is expected, not scope creep.
- **Result: no gaps, no scope creep.**

**Still to do:** a different model reviews ARCHITECTURE v0.2 + this file together with one question: *"Find any requirement without a ticket, and any ticket without a requirement."* Re-run this check at the end of each milestone.
