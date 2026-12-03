# DECISIONS.md — Architecture Decision Records

> Owner of all decisions (ARCHITECTURE §0). Index and status mirror ARCHITECTURE §16; if they differ, fix both in the same PR.
> **Statuses:** Proposed → Accepted → (Deferred / Superseded). An ADR marked **"Proposed — accept with MVP-02"** becomes Accepted when the MVP-02 pull request is approved; change its status line in that PR.
> **Gates:** ADR-001, 002 before MVP-03 · ADR-003–009, 013 before MVP-07 freezes fixtures.

| ID | Decision | Status |
|---|---|---|
| 001 | TanStack Start | Accepted 3 Dec 2026 |
| 002 | Neon Postgres + Neon Auth | Accepted 3 Dec 2026 |
| 003 | Integer grams and sen | Accepted |
| 004 | Derived metrics computed on read | Accepted |
| 005 | Methane annualised over 190 days; 365-day traceability test | Proposed — accept with MVP-02 |
| 006 | GWP for CH₄ = 25 | Proposed — accept with MVP-02 |
| 007 | Drop "0.53 m³ CH₄/day avoided" | Proposed — accept with MVP-02 |
| 008 | Per-school RM/yr = cohort RM/day ÷ 10 × 190 | Proposed — accept with MVP-02 |
| 009 | Only landfill-pathway waste counts toward CH₄ potential | Proposed — accept with MVP-02 |
| 010 | Invite-only accounts | Proposed — accept with MVP-02 |
| 011 | Singapore region for Vercel and Neon | Proposed — accept with MVP-02 |
| 012 | No offline mode in MVP; paper fallback | Proposed — accept with MVP-02 |
| 013 | Baseline rule and baseline period | Accepted 3 Dec 2026 |
| 014 | Test-only sign-in on dev/preview | Accepted 3 Dec 2026 · Deferred to v1.1 |
| 015 | Validation fixtures in `src/schemas`; schemas built in M1 | Accepted 3 Dec 2026 |
| 016 | MVP = Phase 1 only | Accepted 3 Dec 2026 |

---

## ADR-001 · App framework: TanStack Start
**Context.** BRIEF v3 proposed Next.js; the *Build With Me* method, its chapters and starter repos use TanStack Start.
**Decision.** TanStack Start (React, file-based routes, server functions).
**Consequences.** Method, examples and starters line up. Only `src/routes` and server-function wrappers are framework-specific; `domain`, `schemas`, `access`, `services` and `db` stay framework-free, so a later switch to Next.js is contained.
**Status.** Accepted 3 Dec 2026.

## ADR-002 · Database and auth: Neon Postgres + Neon Auth
**Context.** BRIEF v3 left Neon or Supabase open. The method keeps the browser away from the database and avoids all-in-one platforms.
**Decision.** PostgreSQL on Neon, Drizzle for schema and migrations, Neon Auth for magic-link sign-in.
**Consequences.** One vendor next to the data; a database branch per preview; all access through our server with our own role checks (ARCHITECTURE §8).
**Status.** Accepted 3 Dec 2026.

## ADR-003 · Storage units: integer grams and integer sen
**Context.** Floating-point kg and RM drift in sums and comparisons.
**Decision.** Store weights as integer grams and money as integer sen; convert at the edge (`src/schemas`); branded types in `src/domain`.
**Consequences.** Exact sums; unit mix-ups become compile errors; the UI still shows kg and RM.
**Status.** Accepted.

## ADR-004 · Derived metrics computed on read
**Context.** Formulas may be corrected during the pilot.
**Decision.** Store only raw measurements and daily snapshots; compute per-capita, RM, CH₄ and CO₂e on read.
**Consequences.** A formula fix re-flows everywhere; exports record `CONSTANTS_VERSION`. Fine for pilot data volumes (ARCHITECTURE §18).
**Status.** Accepted.

## ADR-005 · Methane annualisation: 190 days default, 365-day traceability test
**Context.** The paper's 157 kg CH₄ → 3.9 t CO₂e/school/yr only works with 365 days of waste; every other figure uses 190 school days (≈ 82 kg CH₄ → 2.05 t).
**Decision.** Engine uses 190 days. A fixture reproduces 3.94 t with `days = 365` so the paper's figure stays traceable. The paper is corrected (v1.1 capstone work).
**Consequences.** Dashboard CO₂e is about half the paper's headline; the methodology note explains why.
**Status.** Proposed — accept with MVP-02.

## ADR-006 · GWP for CH₄ = 25
**Context.** Sources cite 21–25 (AR2/AR4); AR5 = 28, AR6 = 27.9.
**Decision.** `GWP_CH4 = 25`, matching the paper; shown in the UI as an assumption; overridable through the constants argument.
**Consequences.** Consistent with the cited literature; a later switch to AR6 is one constant and a `CONSTANTS_VERSION` bump.
**Status.** Proposed — accept with MVP-02.

## ADR-007 · Drop the "0.53 m³ CH₄/day avoided" figure
**Context.** The drafts state it without a derivation or source.
**Decision.** Avoided CH₄ is computed from kg actually diverted to aerobic treatment. No 0.53 constant exists in code.
**Consequences.** Restored only if a source is found. In the MVP (no diversion log), avoided CH₄ is not shown.
**Status.** Proposed — accept with MVP-02.

## ADR-008 · Per-school annual RM formula
**Context.** The paper writes RM195.78/day × 190 = RM3,719.8/school/yr, but RM195.78 is the 10-school total.
**Decision.** Per-school RM/yr = cohort RM/day ÷ 10 × 190 (= RM3,719.82). Fixture locks it.
**Consequences.** The number is unchanged; the paper's formula is corrected.
**Status.** Proposed — accept with MVP-02.

## ADR-009 · Only landfill-pathway waste counts toward CH₄ potential
**Context.** Each audit records a disposal pathway.
**Decision.** Methane potential uses landfill-pathway grams only; aerobically diverted grams count toward avoided CH₄.
**Consequences.** Schools that compost see lower potential, which is the point.
**Status.** Proposed — accept with MVP-02.

## ADR-010 · Invite-only accounts
**Context.** A small, known pilot group; school data must stay private.
**Decision.** No self sign-up (switched off in Neon Auth). In the MVP a maintainer adds users with a RUNBOOK script; `/admin/users` arrives in v1.1.
**Consequences.** No stranger accounts; adding people needs a maintainer during the MVP.
**Status.** Proposed — accept with MVP-02.

## ADR-011 · Region: Singapore
**Context.** Users are in Malaysia; server and database should sit together.
**Decision.** Vercel functions in `sin1`, Neon in `aws-ap-southeast-1`.
**Consequences.** Low latency to users and between server and DB.
**Status.** Proposed — accept with MVP-02.

## ADR-012 · No offline mode in MVP
**Context.** Offline sync adds conflict handling; canteen connectivity is unknown.
**Decision.** No offline mode. Operators use the paper sheet when offline and enter the day later (`/log` accepts earlier dates).
**Consequences.** Revisit if UAT shows no signal at canteens.
**Status.** Proposed — accept with MVP-02.

## ADR-013 · Baseline rule and baseline period
**Context.** The 12.2 g/student/day reference comes from one study and covers total waste only; there is no reference for plate waste alone.
**Decision.**
- ≥ 10 operating days in the school's baseline period → use the school's own per-capita (total and plate); `source = 'school'`.
- Fewer than 10 → total per-capita uses the 12.2 g reference (`source = 'reference'`); the **20% plate-waste KPI shows `null`** ("needs 10 baseline days").
- **Baseline period = the first 10 operating days of the pilot term**, set when a school is added.
- The UI always labels which baseline is in use.
**Consequences.** No invented plate-waste reference; the plate-waste KPI appears from about week 3.
**Status.** Accepted 3 Dec 2026.

## ADR-014 · Test-only sign-in on dev and preview
**Context.** Playwright cannot click magic links.
**Decision.** A sign-in endpoint for seeded test users only, active only when `VERCEL_ENV ≠ production` and `E2E_AUTH_SECRET` matches; it throws at import in production (ARCHITECTURE §8.4).
**Consequences.** Automated phone tests become possible. Deferred to v1.1 by ADR-016; the MVP uses the manual smoke test.
**Status.** Accepted 3 Dec 2026 · Deferred to v1.1.

## ADR-015 · Validation fixtures live in `src/schemas`
**Context.** `src/domain` may not import Zod, but the validation fixtures were placed there.
**Decision.** Validation fixtures go in `src/schemas/fixtures.test.ts`; Zod schemas are built in M1 so all known-answer tests pass together.
**Consequences.** Layer rules hold; M1 proves both formulas and input checks.
**Status.** Accepted 3 Dec 2026.

## ADR-016 · MVP = Phase 1 only
**Context.** The full design was 55 tickets; the pilot needs to test one assumption fast: *schools will log daily weights if it takes under a minute, and the result helps them act.*
**Decision.** MVP = sign-in, `/log` with result card, school dashboard, CSV export, for 1–3 schools over one term. Everything else in ARCHITECTURE §1.1's right-hand column waits for v1.1.
**Consequences.** 16 tickets. Some tickets take 1–2 hours. Phase 3 (diversion) and the cohort dashboard are not in the pilot; the lead uses the CSV.
**Status.** Accepted 3 Dec 2026.
