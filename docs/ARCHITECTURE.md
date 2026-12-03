# ARCHITECTURE.md — School Canteen Food Waste Platform (SDG 12.3.1(b))

> **Status:** Draft v0.3 · **MVP scope** (ADR-016) · aligned with `TICKETS.md` · 3 Dec 2026 (changelog in §19)
> **Reading tip:** anything marked **(v1.1)** is designed but **not built in the MVP**. §1.1 lists exactly what is in.
> **Reads with:** `docs/BRIEF.md` (what and why) · `AGENTS.md` (house rules, repo root) · `docs/DECISIONS.md` (ADR log) · `docs/TICKETS.md` (build order) · `docs/PLAYBOOK.md` (how we work). All docs live in `docs/`; only `AGENTS.md`, `CLAUDE.md` and `README.md` sit at the repo root.
> **Rule:** If the code and this file disagree, fix one of them in the same PR. If a ticket and this file disagree, **fix this file first**, then the ticket.

---

## 0. Document ownership

Each topic has exactly one owner document. Other documents link to it instead of repeating it.

| Topic | Owner | Notes |
|---|---|---|
| What we build and why (purpose, scope, user stories, "done means") | `docs/BRIEF.md` (one page) | Full v3 spec kept as `docs/BRIEF-v3.md` |
| How it is built: stack, layers, tables, access, environments, CI | **this file** | Supersedes BRIEF v3 §5 and §7 |
| Formulas, constants, citations, golden fixtures | `docs/BRIEF-v3.md` §6 and §10 (MVP) → `docs/METHODOLOGY.md` (v1.1) | Code citations in `constants.ts` are the working record |
| Table and export field dictionary | §7 and §9.3 here (MVP) → `docs/DATA-MODEL.md` (v1.1) | — |
| Decisions | §16 here (MVP) → `docs/DECISIONS.md` (written in MVP-02) | Other docs say "see ADR-0xx" |
| Order and size of work | `docs/TICKETS.md` | Every ticket cites a section of its owner document: this file or an ADR for build work, BRIEF for capstone deliverables |
| Weighing protocol content | Printed paper SOP (MVP) → `docs/SOP.md` + `/sop` (v1.1) | — |

A requirement in this file with no ticket is a **gap**. A ticket with no reference here is **scope creep**: add it here or move it to the backlog (`phase-2` / `phase-4` label). The two-way table at the end of `TICKETS.md` is re-checked at the end of every milestone.

---

## 1. What this system is

A small, mobile-first web app that lets a 10–15 school pilot cohort:

1. **Log** daily canteen food waste at the scale (pre-consumer kitchen + post-consumer plate), in under 60 seconds.
2. **Log** compost / BSFL diversion and its economics (Bangi model).
3. **See** standardised SDG 12.3.1(b) metrics per school and per cohort against each school's baseline (ADR-013) and programme KPIs.
4. **Export** a Food Waste Index Level 2–aligned CSV/JSON dataset.

It covers framework **Phase 1 (Baseline Quantification)** and **Phase 3 (Value Recovery Logging)** only. Phase 2 (student LMS) and Phase 4 (policy) are out.

### 1.1 MVP scope (ADR-016)

The MVP tests one assumption: *schools will log daily weights if it takes under a minute, and the result helps them act.* It covers **Phase 1 only**, for a pilot of 1–3 schools over one term.

| In the MVP | Waits for v1.1 |
|---|---|
| Sign-in (magic link, invite-only; users added by RUNBOOK script) | `/admin/users` invite page |
| `/log`: log today or an earlier day, result card | Diversion / compost log (`/diversion`) — Phase 3 |
| Home + school list + per-school dashboard (`/schools/:id`) | Cohort dashboard (`/dashboard`), charts |
| CSV export (school and cohort) | JSON export, full FWI Level 2 field set |
| Engine: all §6.2 functions except diversion economics in the UI | School profile editing (enrolment can be overridden per day on `/log`) |
| Access checks + access tests | `/sop` page (printed SOP used instead) |
| Preview DB per PR; manual smoke test | Test-only sign-in + Playwright (§8.4) |
| One rehearsed restore; weekly backup done by hand | Ops scripts, structured logs, Lighthouse gate |
|  | METHODOLOGY.md, DATA-MODEL.md, SOP.md split-out; capstone package (M4) |

Diversion functions (`diversionRate`, `compostYield`, `netMargin`) are still **built and tested in the engine** in the MVP, because they cost little and keep the domain complete; only their UI and table waits.

In the §1 list above, item 2 and the JSON part of item 4 are v1.1.

**Architectural priorities, in order**
1. **Numerical fidelity.** Every number traces to a tested formula, a cited constant and a stored snapshot.
2. **Privacy by role.** A user sees only their school(s) or their cohort, enforced on the server.
3. **Fast on a phone at the canteen.** Low JS, few round-trips, works on patchy mobile data.
4. **Boring and small.** One app, one database, one deploy target. No queues, no microservices, no paid AI calls at runtime.

---

## 2. System at a glance

```
 Phone / laptop browser
 ┌──────────────────────────────────────────────┐
 │  UI routes (React, SSR)                       │
 │  /log  /diversion  /schools  /dashboard       │
 │  /export  /sop  /admin                        │
 │  Client sees only rendered data. No DB, no    │
 │  secrets, no constants it can change.         │
 └───────────────┬──────────────────────────────┘
                 │ HTTPS (server functions / route handlers)
 ┌───────────────▼──────────────────────────────┐
 │  App server  (Vercel Functions, region sin1)  │
 │                                               │
 │  1. auth      → who is this? (session)        │
 │  2. schemas   → Zod: parse + validate input   │
 │  3. access    → may this user touch school X? │
 │  4. services  → orchestrate a use case        │
 │        │                    │                 │
 │        ▼                    ▼                 │
 │  5. domain (PURE TS)   6. db (Drizzle)        │
 │     formulas,             queries, tx,        │
 │     constants,            migrations          │
 │     unit conversion                           │
 └────────────────────────────────┬─────────────┘
                                  │ TLS, pooled
                     ┌────────────▼─────────────┐
                     │ Neon Postgres            │
                     │ (aws-ap-southeast-1)     │
                     │ main · preview branches  │
                     └──────────────────────────┘
```

Everything runs in **Singapore** (Vercel `sin1`, Neon `aws-ap-southeast-1`) so the server and the database sit next to each other and close to Malaysian users.

---

## 3. Stack

| Layer | Choice | Why |
|---|---|---|
| Language | TypeScript, `strict: true`; no `any` in `src/domain` | Formula correctness is the product |
| App framework | **TanStack Start** (React, file-based routes, server functions) | Matches the *Build With Me* method and starter repos. See ADR-001 |
| Validation | **Zod** | One schema shared by form, server function and export |
| Database | **PostgreSQL on Neon** | Branching gives a safe DB per preview; browser never touches the DB |
| ORM / migrations | **Drizzle** + `drizzle-kit generate` | Schema as code; reviewed SQL migration files. **Never `push`** |
| Auth | **Neon Auth** (invite-only, email magic link) | Lives next to the data; no extra vendor. See ADR-002 |
| Styling | Tailwind CSS | Mobile-first, no runtime cost |
| Charts | Recharts (lazy-loaded on dashboard only) — **v1.1**; MVP dashboard shows numbers and a simple table | Keeps `/log` light |
| Unit tests | Vitest | Domain + schemas + access rules |
| E2E | **MVP:** manual smoke test (PLAYBOOK §7). **v1.1:** Playwright, signing in via §8.4 | Guards the one critical path |
| CI | GitHub Actions | Typecheck, lint, test, build: required to merge |
| Hosting | Vercel (Preview per PR, Production from `main`) | Git-connected, zero ops |
| Errors | Vercel logs first; Sentry optional at M3 | Start simple |

> **Swap note.** If the team chooses Next.js (App Router) instead (BRIEF v3), only the `src/routes` and server-function wrappers change. `domain`, `schemas`, `access`, `services` and `db` are framework-free by design.

---

## 4. Layers and dependency rules

```
routes  ──▶  services  ──▶  domain
   │            │  ╲
   │            │   ╲──▶  db
   ▼            ▼
schemas ◀──  access
```

| Layer | Folder | May import | Must never import |
|---|---|---|---|
| **domain** | `src/domain` | nothing outside itself | React, TanStack, Drizzle, Zod, `process.env`, `Date.now()` |
| **schemas** | `src/schemas` | `zod`, `domain` (units, enums, limits) | db, routes |
| **db** | `src/db` | `drizzle-orm`, driver | routes, React |
| **access** | `src/server/access` | `db`, `auth` | routes, React |
| **services** | `src/server/services` | `domain`, `schemas`, `db`, `access` | React, routes |
| **routes / UI** | `src/routes`, `src/components` | `services` (via server functions), `schemas`, `domain/format` | `db` directly |

Enforced with ESLint `no-restricted-imports` per folder. CI fails on a violation.

**Why so strict:** the domain module is the scientific core of the capstone. Keeping it pure means it can be tested exhaustively, quoted in the methodology note, and reused unchanged if the framework, DB or UI changes.

---

## 5. Repository layout

```
/
├─ AGENTS.md                 # house rules for any AI agent (root, where agents look)
├─ CLAUDE.md                 # one line: "Read AGENTS.md"
├─ README.md                 # what's here + links to docs/
├─ .env.example              # variable NAMES only (MVP-04)
├─ package.json · tsconfig.json
├─ vite.config.ts            # TanStack Start + React + Tailwind plugins
├─ vitest.config.ts          # unit tests; separate so tests don't load the Start plugin
├─ eslint.config.js          # incl. the §4 layer rules
├─ drizzle.config.ts         # (MVP-04)
├─ vercel.json               # mockups only until MVP-04
├─ mockups/                  # static design mockups (pre-build; see MVP-04)
├─ docs/
│  ├─ BRIEF.md               # one-page brief
│  ├─ BRIEF-v3.md            # full v3 spec: formula reference for the MVP (§0)
│  ├─ BRIEF-v2.md            # superseded
│  ├─ ARCHITECTURE.md        # this file
│  ├─ PLAYBOOK.md            # how we work
│  ├─ DECISIONS.md           # ADR log (see §16)
│  ├─ TICKETS.md             # build order + two-way trace table
│  ├─ RUNBOOK.md             # deploy, migrate, backup, restore, add users, weekly routines
│  ├─ METHODOLOGY.md         # (v1.1) formulas, constants, citations, golden fixtures
│  ├─ DATA-MODEL.md          # (v1.1) tables, constraints, export dictionary
│  └─ SOP.md                 # (v1.1) Hulu Selangor weighing protocol (rendered at /sop)
├─ src/
│  ├─ domain/                # PURE
│  │  ├─ constants.ts        # every constant + citation + CONSTANTS_VERSION
│  │  ├─ units.ts            # kg↔g, RM↔sen, branded types
│  │  ├─ metrics.ts          # per-capita, per-portion, input-loss, annualise
│  │  ├─ economics.ts        # RM loss, diversion rate, compost yield, net margin
│  │  ├─ methane.ts          # CH₄ potential, avoided, CO₂e
│  │  ├─ baseline.ts         # resolveBaseline (ADR-013)
│  │  ├─ kpi.ts              # KPI progress, FWI index
│  │  ├─ aggregate.ts        # period + cohort roll-ups
│  │  ├─ act672.ts           # state → statutory flag
│  │  ├─ format.ts           # display formatting (no I/O)
│  │  └─ *.test.ts           # incl. fixtures.test.ts (formula fixtures)
│  ├─ schemas/               # Zod: school, audit, diversion, export, user
│  │  └─ fixtures.test.ts    # validation fixtures (moved here from domain, ADR-015)
│  ├─ db/
│  │  ├─ schema.ts           # Drizzle tables, enums, constraints
│  │  ├─ client.ts           # pooled Neon connection (server only)
│  │  ├─ queries/            # typed read/write functions per table
│  │  └─ seed/               # 10 demo schools + one test user per role (non-prod only)
│  ├─ server/
│  │  ├─ auth.ts             # session → { userId, role, schoolIds, cohortId }
│  │  ├─ test-auth.ts        # test-only sign-in (§8.4); refuses to load in production
│  │  ├─ access.ts           # assertCanRead/Write(school), cohort scope
│  │  ├─ services/           # logAudit, logDiversion, getDashboard, buildExport
│  │  └─ errors.ts           # typed AppError → status code + safe message
│  ├─ routes/                # file-based routes (see §9)
│  ├─ components/            # forms, result card, KPI cards, charts
│  ├─ router.tsx             # getRouter()
│  ├─ routeTree.gen.ts       # generated on dev/build; git-ignored
│  └─ styles.css             # Tailwind entry
├─ tests/                    # cross-cutting tests (e.g. layer-rules.test.ts proves §4)
├─ scripts/
│  └─ ops/                   # audit-coverage check, backup helper (§7.5, §13)
├─ drizzle/                  # generated SQL migrations (committed, reviewed)
├─ e2e/                      # Playwright smoke tests
└─ .github/
   ├─ pull_request_template.md
   └─ workflows/ci.yml
```

In the MVP, `METHODOLOGY.md`, `DATA-MODEL.md`, `SOP.md`, `test-auth.ts`, `scripts/ops/` and `e2e/` do not exist yet (v1.1). The pilot uses a **printed SOP**, checked by someone who has run the Hulu Selangor weighing protocol. In v1.1 the team writes `docs/SOP.md` and the agent only renders it.

---

## 6. Domain engine (`src/domain`)

### 6.1 Units: exact in storage, kg on screen

| Quantity | Stored / passed in domain as | Entered / shown as |
|---|---|---|
| Weight | **integer grams** (`Grams` branded type) | kg with up to 3 decimals, plus live g preview |
| Money | **integer sen** (`Sen` branded type) | RM 2 d.p. |
| Ratios | `number` 0–1 | % 1 d.p. |
| Gas volume | `number` m³ (derived only, never stored) | m³ 3 d.p. |

- Conversion happens **once**, at the edge: `schemas` parse kg → `Grams` with `Math.round(kg * 1000)`.
- Branded types (`type Grams = number & { __brand: 'g' }`) make it a compile error to pass kg where grams are expected.
- Derived values (per-capita, CH₄, CO₂e) are **computed on read**, never stored. Only raw measurements and snapshots are persisted, so a formula fix re-flows everywhere.

### 6.2 Functions (all pure, all total)

Each function takes plain inputs plus an optional `constants` argument (defaulting to the current set) so tests and the traceability fixture can override, e.g. `days = 365`.

```ts
perCapita(totalG, enrolment)            → g/student/day
perPortion(totalG, portions)            → g/portion/day
inputLossRatio(totalG, inputG | null)   → ratio | null
annualisePerStudent(gPerDay, c)         → kg/student/yr   (× SCHOOL_DAYS)
economicLoss(totalG, c)                 → sen/day, sen/yr
methanePotential(landfilledG, c)        → m³ CH₄/day, kg CH₄, t CO₂e (period + annualised)
methaneAvoided(divertedAerobicG, c)     → m³ CH₄
diversionRate(divertedG, totalG)        → ratio
compostYield(outputG, divertedG)        → ratio
netMargin(soldG, priceSenPerKg, costSen)→ sen
resolveBaseline(baselineAudits, c)      → { total, post, source: 'school'|'reference', days }   (ADR-013)
kpiProgress(currentPerCapita, baseline) → ratio (target ≥ 0.20 / 0.50)
fwiIndex(currentPerCapita, baseline)    → index (baseline = 100)
aggregate(audits[], period)             → operating-day averages, sums, composition
```

Division by zero (enrolment 0, no input weight) returns `null`, never `Infinity`/`NaN`. The UI renders `null` as "—".

**Baseline rule (ADR-013).** `resolveBaseline` takes the school's audits inside `baseline_start…baseline_end`:
- **≥ 10 operating days with data** → the school's own per-capita (Σ g ÷ Σ enrolment-days), for total and for post-consumer; `source = 'school'`.
- **Fewer than 10** → total per-capita falls back to the reference `BASELINE_G_PER_STUDENT_DAY` (12.2); `source = 'reference'`. There is **no reference value for post-consumer only**, so the **20% plate-waste KPI returns `null`** ("needs 10 baseline days") until the school's own baseline exists. The FWI index and 50% SDG trajectory use total per-capita and work with either source.
- **Baseline period:** for pilot schools, `baseline_start…baseline_end` is set to the **first 10 operating days of the pilot term**, so the school's own baseline (and the plate-waste KPI) appears from about week 3. Set when the school is added (RUNBOOK, MVP-16); the demo seed does the same.
- The UI always labels which baseline is in use.

### 6.3 Constants and versioning

- All constants live in `constants.ts` with a citation comment (author, year, table/page).
- `CONSTANTS_VERSION` (e.g. `"2026.12-1"`) is bumped whenever a constant changes. It is written into every export and shown in the dashboard footer.
- ADR-005 to ADR-009 (190 vs 365 days, GWP 25, dropping the unexplained 0.53 m³ figure, per-school RM formula, landfill-only CH₄) were **accepted on 3 Dec 2026** in `docs/DECISIONS.md`, so the golden fixtures can be frozen in MVP-07.

### 6.4 Golden fixtures

Fixtures are split by layer so `src/domain` never imports Zod (ADR-015):

| File | Fixtures |
|---|---|
| `src/domain/fixtures.test.ts` | Hulu Selangor cohort (RM/kg 1.93, RM 3,719.82/school/yr), per-school CH₄ 0.6015 m³/day, 365-day traceability 3.94 t, 190-day default 2.05 t, 2.318 kg/student/yr, Bangi 38.7% yield / RM1,315, baseline rule (9 vs 10 days) |
| `src/schemas/fixtures.test.ts` | Validation rejects: negative kg, kg > 500/stream/day, enrolment = 0, categories > plate total, future date |

Both run in M1. **CI fails if any fixture drifts.** 100% line coverage is required on `src/domain`.

---

## 7. Data layer

### 7.1 Tables (summary; full dictionary in `docs/DATA-MODEL.md`)

| Table | Purpose | Key columns |
|---|---|---|
| `cohorts` | Pilot district grouping | `id, name, district, start_date` |
| `schools` | Registry | `id, cohort_id, name, district, state, act672, level, enrolment, avg_daily_portions, recovery_setup, baseline_start, baseline_end` |
| `waste_audits` | One row per school per operating day | `school_id, audit_date, pre_g, post_g, post_staple_g?, post_veg_g?, post_protein_g?, post_other_g?, input_g?, pathway, enrolment_snapshot, portions_snapshot, notes?, created_by, updated_by, timestamps` |
| `diversion_logs` *(v1.1)* | Compost / BSFL periods | `school_id, period_start, period_end, method, diverted_g, output_g, sold_g, price_sen_per_kg, operating_cost_sen, created_by` |
| `memberships` | Role + school/cohort assignment for an auth user | `user_id, role, cohort_id, school_id?` |
| `audit_events` | Append-only change log | `actor_id, entity, entity_id, action, before, after, at` |

Users themselves live in Neon Auth; `memberships` links them to our data.

**Every write** to `schools`, `waste_audits`, `diversion_logs` and `memberships` writes an `audit_events` row **in the same transaction**.

### 7.2 "Never break" rules as database constraints

| Rule | Enforced by |
|---|---|
| One audit per school per day | `UNIQUE (school_id, audit_date)` |
| No negative weights; hard cap 500 kg/stream/day | `CHECK (pre_g BETWEEN 0 AND 500000)` etc. |
| Plate-waste categories ≤ plate total | `CHECK (coalesce(post_staple_g,0)+… <= post_g)` |
| Enrolment and portions > 0 | `CHECK (enrolment > 0)`, `CHECK (enrolment_snapshot > 0)` |
| Every audit has a school; every school a cohort | `NOT NULL` + FK `ON DELETE RESTRICT` |
| Diversion period is valid | `CHECK (period_end >= period_start)`, `output_g <= diverted_g` |
| Pathway is a known value | Postgres enum |

Zod mirrors these for friendly messages; the database is the last line of defence.

### 7.3 Snapshots

Each audit stores the **enrolment and portions in force that day**. Editing a school's enrolment never rewrites past results. Exports record `CONSTANTS_VERSION`.

### 7.4 Migrations and branches

- Change `schema.ts` → `npm run db:generate` → commit the SQL file → review it in the PR.
- Each Vercel Preview gets its own **Neon branch** (Vercel–Neon integration), migrated and seeded with the 10 demo schools **and one test user per role** (§8.3).
- Production migrations follow `docs/RUNBOOK.md`: branch prod → rehearse → `pg_dump` backup → apply at a quiet hour → keep the branch 1–2 days. **A human runs production migrations; the agent never has production credentials.**
- Prefer additive changes (add column → backfill → switch reads → drop later).

### 7.5 Backups

Neon point-in-time restore is the first line. On top of that:
- **One rehearsed restore before the pilot starts** (MVP-16).
- **Weekly `pg_dump`** during the pilot to storage only the team can reach. This is a **pilot routine** with a named owner and a calendar slot, recorded in `RUNBOOK.md` (MVP-16). A human runs it by hand with production credentials. A helper script in `scripts/ops/` is v1.1.

---

## 8. Identity, roles and access

### 8.1 Roles

| Role | Scope |
|---|---|
| `field` | Assigned school(s): create/edit own audits and diversion logs |
| `coordinator` | Own school: read/create/edit audits and diversion; edit school profile; export own school |
| `lead` | Whole cohort: read all, export cohort, invite and assign users |

Accounts are **invite-only** (ADR-010). Self sign-up is **switched off** in Neon Auth. A lead invites by email and assigns role + school.

### 8.2 The access check pattern

Every server function that touches private data follows the same four lines, in this order:

```ts
const session = await requireSession();               // 401 if none
const input   = AuditInput.parse(raw);                // 400 if invalid
await assertCanWriteSchool(session, input.schoolId);  // 403 / 404 if not theirs
return services.logAudit(session, input);             // only now touch the DB
```

- Reads go through query helpers that **take the session and add the scope filter themselves** (`WHERE school_id = ANY($schoolIds)` or `cohort_id = $cohortId`). There is no unscoped read helper.
- Asking for another school's record returns **404, not 403**, so IDs cannot be probed.
- Access rules have their own Vitest suite: for every table × role, one allowed case and one denied case.

### 8.3 Account bootstrap

The invite page (`/admin/users`) is v1.1, but tests and previews need users from M2, and the MVP pilot needs real users.

| Environment | How users exist |
|---|---|
| Local / dev / preview | `npm run db:seed-users` creates **one `lead`, one `coordinator`, one `field`** user (fixed test emails) with memberships in the demo cohort. Runs automatically with the preview seed. **Refuses to run when `VERCEL_ENV=production`.** |
| Production | A maintainer adds users with a `RUNBOOK.md` step (create Neon Auth user + insert one `memberships` row, with an `audit_events` row). In the MVP **every** account is added this way; from v1.1, only the first lead is, and the rest come through `/admin/users`. |

### 8.4 Test-only sign-in (preview and dev only) — v1.1

Magic links cannot be clicked by Playwright. `src/server/test-auth.ts` exposes a sign-in endpoint that issues a session for a **seeded test user only** (§8.3), and only when **all** of these hold (ADR-014):
- `VERCEL_ENV` is not `production`, **and**
- `E2E_AUTH_SECRET` is set and matches the request header.

The module **throws at import time in production**, and a unit test proves it. `E2E_AUTH_SECRET` is set only in Vercel Preview and local `.env.local`, never in Production.

---

## 9. Routes and core flows

| Route | Who | Purpose | Release |
|---|---|---|---|
| `/` | all | Role-aware home: "Log today" button, latest result | MVP |
| `/log` | field, coordinator | Daily audit form → result card; date picker for earlier days | MVP |
| `/log/:date` | field, coordinator | Edit an existing day (overwrite confirm) | MVP |
| `/schools`, `/schools/:id` | coordinator (own), lead | School list + per-school dashboard (view only) | MVP |
| `/export` | coordinator (own), lead | CSV download | MVP (JSON v1.1) |
| `/diversion` | field, coordinator | Compost/BSFL period log + net margin | v1.1 |
| `/schools/:id/edit` | coordinator (own) | Edit school profile | v1.1 |
| `/dashboard` | lead | Cohort view: KPIs, FWI index, school comparison | v1.1 |
| `/sop` | all | Weighing protocol, stream separation, Act 672 categories | v1.1 |
| `/admin/users` | lead | Invite and assign | v1.1 |

### 9.1 Log an audit (the critical path)

```
Operator at scale
  │ opens /log  (school + today pre-selected; enrolment & portions pre-filled)
  │ types pre kg, post kg, [categories], [input kg], pathway
  │   └─ client shows live g/student and g/portion preview (domain/format, no network)
  │   └─ soft warnings: >50 kg/stream, or g/student >10× baseline ("Did you mean grams?")
  ▼ Save
Server function logAudit
  1 session  2 Zod parse (kg → Grams)  3 assertCanWriteSchool
  4 upsert waste_audits (unique school+date; edit = explicit overwrite confirm)
  5 write audit_events row  (same transaction)
  6 domain.compute(row) → result
  ▼
Result card: g/student · g/portion · % input lost · RM lost · CH₄ potential (labelled "theoretical")
```

Target: **≤ 2 network round-trips** from opening `/log` to seeing the result.

### 9.2 Dashboard

Server loads scoped audits for the period → `domain.aggregate` → `domain.resolveBaseline` → cards and trend. Measured metrics (kg, g/student, RM) and modelled metrics (CH₄, CO₂e) are in **visually separate cards**, and the modelled card carries the "theoretical ultimate potential; k = 0.078/yr; not actual emissions" note. Every dashboard states **which baseline is in use** (school or reference) and shows `CONSTANTS_VERSION` in the footer.

### 9.3 Export

`buildExport(session, scope, period)` → scoped query → `domain.aggregate` per school → validated against `ExportRow` Zod schema → CSV (UTF-8 with BOM for Excel). JSON is v1.1. In the MVP, diversion columns (`diverted_kg`, `diversion_rate`, `ch4_m3_avoided`) are left empty. Columns follow BRIEF v3 §7.3 plus `baseline_source`, `constants_version` and `generated_at`. The same schema drives a Vitest snapshot test.

Cohort per-capita is computed as **Σ grams ÷ Σ enrolment-days**, not an average of school averages (documented in `METHODOLOGY.md`).

---

## 10. Validation and unit safety

| Layer | What it catches |
|---|---|
| Input UI | `inputmode="decimal"`, kg suffix always visible, live g preview |
| Zod (client + server, same schema) | Type, range, required fields, category sum, date not in future |
| Soft warnings (UI only) | > 50 kg/stream/day; g/student > 10× baseline |
| Database | Constraints in §7.2 |
| Domain | Branded units; `null` on divide-by-zero |

The server **never trusts** client-side validation; it re-parses every request.

---

## 11. Environments, configuration and secrets

| Env | Vercel | Database | Who has credentials |
|---|---|---|---|
| Local | `npm run dev` | Neon **dev** branch, seeded (schools + test users) | Developer + agent |
| Preview | Per PR | Neon branch per preview (auto-created, seeded) | Vercel only |
| Production | `main` | Neon `main` | Vercel + named maintainers only |

**Variables** (`.env.example` lists names, never values):

```
DATABASE_URL            # pooled, server only
DATABASE_URL_UNPOOLED   # migrations only
NEON_AUTH_*             # auth project keys, server only
APP_BASE_URL
E2E_AUTH_SECRET         # v1.1. Local + Preview ONLY. Never set in Production (§8.4)
```

Rules (from AGENTS.md / the five gates):
- Secrets live only in Vercel env vars and git-ignored `.env.local`. Never in code, Git, chat or any client-exposed variable (no `VITE_`/`PUBLIC_` prefix on secrets).
- The agent works against the **dev** branch only.
- Usage alerts are set on Vercel and Neon. The app makes **no paid AI calls**.

---

## 12. CI/CD

```
feature branch ──PR──▶ GitHub Actions ──▶ Vercel Preview (+ Neon branch, seeded)
                          │ tsc --noEmit                 │ smoke test (RUNBOOK)
                          │ eslint (incl. layer rules)   │ different-model review
                          │ vitest (domain 100% lines)   ▼
                          │ build                     merge ──▶ Production
                          │ (v1.1) playwright smoke on preview URL
```

- Trunk-based: short branches, squash-merge to `main`.
- All CI checks are **required** before merge (branch protection on `main`).
- **PR template** (`.github/pull_request_template.md`) asks for: ticket ID · Preview link · architecture refs · checkbox *"Changes architecture? → ARCHITECTURE.md updated in this PR"* · checkbox *"New formula/constant? → fixture + citation"* · different-model review done.
- A **different model** from the builder reviews the raw diff + ticket before merge, and checks the ticket's architecture refs.

---

## 13. Errors, logging and observability

- Typed `AppError` (`Unauthorized`, `Forbidden`, `NotFound`, `Validation`, `Conflict`) → correct HTTP status + a polite message. Detail goes to server logs only.
- No empty `catch` blocks. A failed save shows "Not saved. Your numbers are still here. Try again." and keeps the form state.
- **MVP:** Vercel's default logs plus the `AppError` detail. **v1.1:** structured JSON logs (route, userId hash, schoolId, outcome, ms); Sentry only if needed.
- **Weekly silent-failure check** during the pilot: count audits per school in the DB vs. operating days expected. In the MVP this is a **SQL query in `RUNBOOK.md`** run by hand by the routine owner alongside the weekly backup (MVP-16). The `scripts/ops/audit-coverage` script is v1.1.

---

## 14. Performance, accessibility and language

- **Budget for `/log`:** < 100 KB JS gzipped, interactive in < 3 s on a mid-range Android on 4G. In the MVP this is **checked once by hand** before release (MVP-16); the Lighthouse ≥ 85 CI gate is v1.1.
- Charts are lazy-loaded and only on dashboard routes.
- Layout tested at **360 px** width; tap targets ≥ 44 px; large numeric inputs.
- Accessible chart palette; numbers are always also shown as text.
- **Language:** all UI strings go through a small `t()` helper from the first UI ticket, with `en` first. A `ms` (Bahasa Melayu) file can be added without touching components (open question in BRIEF §11).
- **Offline:** not in MVP. Fallback is the paper weighing sheet from the SOP, entered later (the logger accepts past dates). Revisit if UAT shows connectivity loss at the canteen.

---

## 15. Security and personal data (PDPA 2010)

- **No student-level data.** Only aggregate counts (enrolment, portions) and staff emails.
- All DB access server-side; scope filters on every query (§8.2).
- HTTPS only; secure, `HttpOnly`, `SameSite=Lax` session cookies (managed by Neon Auth).
- CSRF protection on mutations via the framework's server-function mechanism + same-site cookies.
- `audit_events` records who changed what (§7.1), for data-quality disputes in the pilot.
- Test-only sign-in cannot exist in production (§8.4).
- Data ownership after the pilot (school / PPD / SWCorp) is an open question; the export format is the portability guarantee.

---

## 16. Decision log (ADR index)

Recorded in full in `docs/DECISIONS.md`.

| ID | Decision | Status |
|---|---|---|
| ADR-001 | Framework: TanStack Start (book stack) vs Next.js (BRIEF v3) | **Accepted 3 Dec 2026: TanStack Start** |
| ADR-002 | DB + auth: Neon + Neon Auth vs Supabase | **Accepted 3 Dec 2026: Neon + Neon Auth** |
| ADR-003 | Storage units: integer grams + integer sen | Accepted |
| ADR-004 | Derived metrics computed on read, not stored | Accepted |
| ADR-005 | Methane annualisation basis: 190 days default, 365 traceability test | Accepted 3 Dec 2026 |
| ADR-006 | `GWP_CH4 = 25`, shown as assumption | Accepted 3 Dec 2026 |
| ADR-007 | Drop the unexplained "0.53 m³ CH₄/day avoided" figure | Accepted 3 Dec 2026 |
| ADR-008 | Per-school RM formula = cohort RM/day ÷ 10 × 190 | Accepted 3 Dec 2026 |
| ADR-009 | Only landfill-pathway kg counts toward CH₄ potential | Accepted 3 Dec 2026 |
| ADR-010 | Invite-only accounts; no self-sign-up | Accepted 3 Dec 2026 |
| ADR-011 | Region: Singapore for both Vercel and Neon | Accepted 3 Dec 2026 |
| ADR-012 | No offline mode in MVP; paper fallback | Accepted 3 Dec 2026 |
| ADR-013 | Baseline: school's own after ≥ 10 baseline days, else reference 12.2 g; plate-waste KPI `null` until own baseline; baseline period = first 10 operating days of the pilot term | **Accepted 3 Dec 2026** |
| ADR-014 | Test-only sign-in on dev/preview, impossible in production | Accepted 3 Dec 2026 · **deferred to v1.1** (ADR-016) |
| ADR-015 | Validation fixtures live in `src/schemas`; Zod schemas move to M1 | **Accepted 3 Dec 2026** |
| ADR-016 | MVP = Phase 1 only (log, result, school dashboard, CSV export) for 1–3 schools; everything in §1.1's right-hand column waits for v1.1 | **Accepted 3 Dec 2026** |

ADR-001 and ADR-002 must be **Accepted before MVP-03** (repo setup). ADR-003 to ADR-009 and ADR-013 must be **Accepted before MVP-07 freezes the fixtures**.

---

## 17. Milestone mapping

| Milestone | Tickets | Architecture delivered |
|---|---|---|
| **M0 Set-up** | MVP-01, 02 | Accounts and gates; one-page BRIEF; `AGENTS.md`; ADR-001…016 recorded, gating ADRs accepted |
| **M1 Engine and skeleton** | MVP-03 – 07 | Repo + CI + layer rules + PR template; production hello page; Neon dev branch; `src/domain` complete with formula fixtures green; `src/schemas` with validation fixtures green |
| **M2 Core flow** | MVP-08 – 14 | All tables + first migration; 10 demo schools; preview DB per PR; sign-in + memberships + seeded test users; access checks + tests; `/`, `/log` (incl. earlier days), result card, `/schools/:id` dashboard |
| **M3 Pilot-ready** | MVP-15, 16 | CSV export; RUNBOOK; rehearsed restore; weekly routines owned; production release; pilot users added |
| **v1.1** | backlog | Everything in §1.1's right-hand column |

## 18. Explicitly not in this architecture (and when to revisit)

| Not built | Because | Revisit when |
|---|---|---|
| Smart-scale / IoT ingestion | Manual entry takes < 60 s | > 50 schools, or UAT shows entry errors persist |
| National KPM SSO | Pilot is 10–15 schools | Ministry adoption beyond one district |
| Background jobs / queues | All work fits in one request | Exports exceed function time limits |
| Stored aggregates / materialised views | Pilot data is tiny (≈ 15 schools × 190 days) | Dashboard p95 > 1 s |
| First-order-decay methane model | Needs multi-year data; disclaimer suffices | Phase 4 policy work |
| Student accounts / LMS | Phase 2 scope | After pilot evaluation |
| Offline / PWA sync | Adds conflict-resolution complexity | UAT shows no signal at canteens |
| Automated scheduled backups / cron | Human-run weekly routine is enough for 10–15 schools | Pilot extends beyond one district or one term |

---

## 19. Changelog

**v0.3.2 — 3 Dec 2026 (MVP-03)**
- §5: root config files, `src/router.tsx`, `src/styles.css`, generated `routeTree.gen.ts` and `tests/` listed.

**v0.3.1 — 3 Dec 2026**
- §5: docs live in `docs/`; only `AGENTS.md`, `CLAUDE.md`, `README.md` at root; `mockups/` and `vercel.json` listed; v3 brief becomes `docs/BRIEF-v3.md` (MVP-02).
- §6.2, §16: ADR-013 fully accepted; baseline period = first 10 operating days of the pilot term.

**v0.3 — 3 Dec 2026 (MVP cut, ADR-016)**
- §1.1 new: MVP scope table; Phase 1 only; diversion, cohort dashboard, charts, JSON export, admin UI, `/sop`, school profile editing, Playwright, ops scripts and doc split-outs move to v1.1.
- §0: METHODOLOGY, DATA-MODEL and SOP marked v1.1; their MVP stand-ins named.
- §3, §5, §8.3, §8.4, §9, §9.3, §11–14: each v1.1 item marked; MVP fallbacks stated (manual smoke test, RUNBOOK user script, hand-run weekly checks, one-off speed check).
- §16: ADR-014 deferred; ADR-016 added; gates re-pointed to MVP ticket IDs.
- §17: milestones mapped to the 16 MVP tickets.


**v0.2 — 3 Dec 2026 (alignment with TICKETS.md)**
- §0 new: document ownership table and gap / scope-creep rule.
- §5: added `baseline.ts`, `src/schemas/fixtures.test.ts`, `test-auth.ts`, `scripts/ops/`, `docs/TICKETS.md`, PR template; named the owner and checker of `SOP.md`.
- §6.2: added `resolveBaseline` and the ADR-013 baseline rule; `diversionRate` assigned to `economics.ts`.
- §6.4: validation fixtures moved from `src/domain` to `src/schemas` (fixes the contradiction with §4's "domain never imports Zod"); both fixture sets run in M1 (ADR-015).
- §7.1: every write to the four mutable tables writes `audit_events` in the same transaction.
- §7.4, §11: previews and dev are seeded with test users; `E2E_AUTH_SECRET` added (Local + Preview only).
- §7.5, §13: weekly backup and weekly coverage check made pilot routines with an owner.
- §8.1: self sign-up switched off. §8.3 new: account bootstrap. §8.4 new: test-only sign-in (ADR-014).
- §9, §9.2, §9.3: home "latest result" arrives with logging; dashboards label the baseline in use; export adds `baseline_source`.
- §12: PR template contents; branch protection; reviewer checks architecture refs.
- §16: ADR-013, 014, 015 added; gating rules added.
- §17: M1 gains schemas + PR template; M2 gains seeded test users; M3 gains test-only sign-in, pilot routines, first production lead.
- §18: automated backups listed as not built.

**v0.1 — 3 Dec 2026** — first draft for build kickoff.
