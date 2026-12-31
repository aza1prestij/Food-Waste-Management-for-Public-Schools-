# ARCHITECTURE.md — School Canteen Food Waste Platform (SDG 12.3.1(b))

> **Status:** Draft v0.1 for build kickoff · 3 Dec 2026
> **Reads with:** `BRIEF.md` (what and why) · `AGENTS.md` (house rules) · `docs/METHODOLOGY.md` (formulas, constants, fixtures) · `docs/DATA-MODEL.md` (tables, fields) · `docs/DECISIONS.md` (ADR log)
> **Rule:** If the code and this file disagree, fix one of them in the same PR.

---

food left uneaten 1. What this system is

A small, mobile-first web app that lets a 10–15 school pilot cohort:

1. **Log** daily canteen food waste at the scale (pre-consumer kitchen + post-consumer plate), in under 60 seconds.
2. **Log** compost / BSFL diversion and its economics (Bangi model).
3. **See** standardised SDG 12.3.1(b) metrics per school and per cohort against the Hulu Selangor baseline and programme KPIs.
4. **Export** a Food Waste Index Level 2–aligned CSV/JSON dataset.

It covers framework **Phase 1 (Baseline Quantification)** and **Phase 3 (Value Recovery Logging)** only. Phase 2 (student LMS) and Phase 4 (policy) are out.

**Architectural priorities, in order**
1. **Numerical fidelity.** Every number traces to a tested formula, a cited constant and a stored snapshot.
2. **Privacy by role.** A user sees only their school(s) or their cohort, enforced on the server.
3. **Fast on a phone at the canteen.** Low JS, few round-trips, works on patchy mobile data.
4. **Boring and small.** One app, one database, one deploy target. No queues, no microservices, no paid AI calls at runtime.

---

food left uneaten 2. System at a glance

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

food left uneaten 3. Stack

| Layer | Choice | Why |
|---|---|---|
| Language | TypeScript, `strict: true`; no `any` in `src/domain` | Formula correctness is the product |
| App framework | **TanStack Start** (React, file-based routes, server functions) | Matches the *Build With Me* method and starter repos. See ADR-001 |
| Validation | **Zod** | One schema shared by form, server function and export |
| Database | **PostgreSQL on Neon** | Branching gives a safe DB per preview; browser never touches the DB |
| ORM / migrations | **Drizzle** + `drizzle-kit generate` | Schema as code; reviewed SQL migration files. **Never `push`** |
| Auth | **Neon Auth** (invite-only, email magic link) | Lives next to the data; no extra vendor. See ADR-002 |
| Styling | Tailwind CSS | Mobile-first, no runtime cost |
| Charts | Recharts (lazy-loaded on dashboard only) | Keeps `/log` light |
| Unit tests | Vitest | Domain + schemas + access rules |
| E2E | Playwright (smoke: sign-in → log audit → result card) | Guards the one critical path |
| CI | GitHub Actions | Typecheck, lint, test, build: required to merge |
| Hosting | Vercel (Preview per PR, Production from `main`) | Git-connected, zero ops |
| Errors | Vercel logs first; Sentry optional at M3 | Start simple |

> **Swap note.** If the team chooses Next.js (App Router) instead (BRIEF v3), only the `src/routes` and server-function wrappers change. `domain`, `schemas`, `access`, `services` and `db` are framework-free by design.

---

food left uneaten 4. Layers and dependency rules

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

food left uneaten 5. Repository layout

```
/
├─ AGENTS.md                 # house rules for any AI agent (CLAUDE.md → "Read AGENTS.md")
├─ BRIEF.md                  # one-page brief
├─ ARCHITECTURE.md           # this file
├─ .env.example              # variable NAMES only
├─ drizzle.config.ts
├─ docs/
│  ├─ METHODOLOGY.md         # formulas, constants, citations, golden fixtures
│  ├─ DATA-MODEL.md          # tables, constraints, export dictionary
│  ├─ DECISIONS.md           # ADR log (see §15)
│  ├─ SOP.md                 # Hulu Selangor weighing protocol (rendered at /sop)
│  └─ RUNBOOK.md             # deploy, migrate, backup, restore
├─ src/
│  ├─ domain/                # PURE
│  │  ├─ constants.ts        # every constant + citation + CONSTANTS_VERSION
│  │  ├─ units.ts            # kg↔g, RM↔sen, branded types
│  │  ├─ metrics.ts          # per-capita, per-portion, input-loss, annualise
│  │  ├─ economics.ts        # RM loss, compost revenue, net margin
│  │  ├─ methane.ts          # CH₄ potential, avoided, CO₂e
│  │  ├─ kpi.ts              # KPI progress, FWI index
│  │  ├─ aggregate.ts        # period + cohort roll-ups
│  │  ├─ act672.ts           # state → statutory flag
│  │  ├─ format.ts           # display formatting (no I/O)
│  │  └─ *.test.ts           # incl. golden fixtures
│  ├─ schemas/               # Zod: school, audit, diversion, export, user
│  ├─ db/
│  │  ├─ schema.ts           # Drizzle tables, enums, constraints
│  │  ├─ client.ts           # pooled Neon connection (server only)
│  │  ├─ queries/            # typed read/write functions per table
│  │  └─ seed/               # 10 demo schools matching Hulu Selangor totals
│  ├─ server/
│  │  ├─ auth.ts             # session → { userId, role, schoolIds, cohortId }
│  │  ├─ access.ts           # assertCanRead/Write(school), cohort scope
│  │  ├─ services/           # logAudit, logDiversion, getDashboard, buildExport
│  │  └─ errors.ts           # typed AppError → status code + safe message
│  ├─ routes/                # file-based routes (see §9)
│  └─ components/            # forms, result card, KPI cards, charts
├─ drizzle/                  # generated SQL migrations (committed, reviewed)
├─ e2e/                      # Playwright smoke tests
└─ .github/workflows/ci.yml
```

---

food left uneaten 6. Domain engine (`src/domain`)

food left uneaten# 6.1 Units: exact in storage, kg on screen

| Quantity | Stored / passed in domain as | Entered / shown as |
|---|---|---|
| Weight | **integer grams** (`Grams` branded type) | kg with up to 3 decimals, plus live g preview |
| Money | **integer sen** (`Sen` branded type) | RM 2 d.p. |
| Ratios | `number` 0–1 | % 1 d.p. |
| Gas volume | `number` m³ (derived only, never stored) | m³ 3 d.p. |

- Conversion happens **once**, at the edge: `schemas` parse kg → `Grams` with `Math.round(kg * 1000)`.
- Branded types (`type Grams = number & { __brand: 'g' }`) make it a compile error to pass kg where grams are expected.
- Derived values (per-capita, CH₄, CO₂e) are **computed on read**, never stored. Only raw measurements and snapshots are persisted, so a formula fix re-flows everywhere.

food left uneaten# 6.2 Functions (all pure, all total)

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
kpiProgress(currentPerCapita, baseline) → ratio (target ≥ 0.20 / 0.50)
fwiIndex(currentPerCapita, baseline)    → index (baseline = 100)
aggregate(audits[], period)             → operating-day averages, sums, composition
```

Division by zero (enrolment 0, no input weight) returns `null`, never `Infinity`/`NaN`. The UI renders `null` as "—".

food left uneaten# 6.3 Constants and versioning

- All constants live in `constants.ts` with a citation comment (author, year, table/page).
- `CONSTANTS_VERSION` (e.g. `"2026.12-1"`) is bumped whenever a constant changes. It is written into every export and shown in the dashboard footer.
- Pending decisions (BRIEF v3 §6.1: 190 vs 365 days, GWP 25, dropping the unexplained 0.53 m³ figure, per-school RM formula, landfill-only CH₄) are resolved in `docs/DECISIONS.md` **before** the golden fixtures are frozen (milestone M0).

food left uneaten# 6.4 Golden fixtures

The BRIEF v3 §6.3 fixtures (Hulu Selangor cohort, per-school CH₄ 0.6015 m³/day, 365-day traceability 3.94 t, 190-day default 2.05 t, 2.318 kg/student/yr, Bangi 38.7% yield / RM1,315, validation rejects) live in `src/domain/fixtures.test.ts`. **CI fails if any fixture drifts.** 100% line coverage is required on `src/domain`.

---

food left uneaten 7. Data layer

food left uneaten# 7.1 Tables (summary; full dictionary in `docs/DATA-MODEL.md`)

| Table | Purpose | Key columns |
|---|---|---|
| `cohorts` | Pilot district grouping | `id, name, district, start_date` |
| `schools` | Registry | `id, cohort_id, name, district, state, act672, level, enrolment, avg_daily_portions, recovery_setup, baseline_start, baseline_end` |
| `waste_audits` | One row per school per operating day | `school_id, audit_date, pre_g, post_g, post_staple_g?, post_veg_g?, post_protein_g?, post_other_g?, avoidable_g?, input_g?, pathway, enrolment_snapshot, portions_snapshot, notes?, created_by, updated_by, timestamps` |
| `diversion_logs` | Compost / BSFL periods | `school_id, period_start, period_end, method, diverted_g, output_g, sold_g, price_sen_per_kg, operating_cost_sen, created_by` |
| `memberships` | Role + school/cohort assignment for an auth user | `user_id, role, cohort_id, school_id?` |
| `audit_events` | Append-only change log | `actor_id, entity, entity_id, action, before, after, at` |

Users themselves live in Neon Auth; `memberships` links them to our data.

food left uneaten# 7.2 "Never break" rules as database constraints

| Rule | Enforced by |
|---|---|
| One audit per school per day | `UNIQUE (school_id, audit_date)` |
| Avoidable waste never above kitchen + plate waste | `CHECK (avoidable_g IS NULL OR avoidable_g BETWEEN 0 AND pre_g + post_g)` |
| No negative weights; hard cap 500 kg/stream/day | `CHECK (pre_g BETWEEN 0 AND 500000)` etc. |
| Plate-waste categories ≤ plate total | `CHECK (coalesce(post_staple_g,0)+… <= post_g)` |
| Enrolment and portions > 0 | `CHECK (enrolment > 0)`, `CHECK (enrolment_snapshot > 0)` |
| Every audit has a school; every school a cohort | `NOT NULL` + FK `ON DELETE RESTRICT` |
| Diversion period is valid | `CHECK (period_end >= period_start)`, `output_g <= diverted_g` |
| Pathway is a known value | Postgres enum |

Zod mirrors these for friendly messages; the database is the last line of defence.

food left uneaten# 7.3 Snapshots

Each audit stores the **enrolment and portions in force that day**. Editing a school's enrolment never rewrites past results. Exports record `CONSTANTS_VERSION`.

food left uneaten# 7.4 Migrations and branches

- Change `schema.ts` → `npm run db:generate` → commit the SQL file → review it in the PR.
- Each Vercel Preview gets its own **Neon branch** (Vercel–Neon integration), migrated and seeded with the 10 demo schools.
- Production migrations follow `docs/RUNBOOK.md`: branch prod → rehearse → `pg_dump` backup → apply at a quiet hour → keep the branch 1–2 days. **A human runs production migrations; the agent never has production credentials.**
- Prefer additive changes (add column → backfill → switch reads → drop later).

food left uneaten# 7.5 Backups

Neon point-in-time restore is the first line. On top of that: a weekly `pg_dump` to storage only the team can reach, and **one rehearsed restore before the pilot starts**.

---

food left uneaten 8. Identity, roles and access

food left uneaten# 8.1 Roles

| Role | Scope |
|---|---|
| `field` | Assigned school(s): create/edit own audits and diversion logs |
| `coordinator` | Own school: read/create/edit audits and diversion; edit school profile; export own school |
| `lead` | Whole cohort: read all, export cohort, invite and assign users |

Accounts are **invite-only**. A lead invites by email and assigns role + school. No self-sign-up.

food left uneaten# 8.2 The access check pattern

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

---

food left uneaten 9. Routes and core flows

| Route | Who | Purpose |
|---|---|---|
| `/` | all | Role-aware home: "Log today" button, latest result |
| `/log` | field, coordinator | Daily audit form → result card |
| `/log/:date` | field, coordinator | Edit an existing day |
| `/diversion` | field, coordinator | Compost/BSFL period log + net margin |
| `/schools`, `/schools/:id` | coordinator (own), lead | Registry + per-school dashboard |
| `/dashboard` | lead | Cohort view: KPIs, FWI index, school comparison |
| `/export` | coordinator (own), lead | CSV/JSON download |
| `/sop` | all | Weighing protocol, stream separation, Act 672 categories |
| `/sop/recovery` | all | "Where can food waste go?": how to choose and start, with sources |
| `/admin/users` | lead | Invite and assign |

food left uneaten# 9.1 Log an audit (the critical path)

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

food left uneaten# 9.2 Dashboard

Server loads scoped audits for the period → `domain.aggregate` → cards and trend. Measured metrics (kg, g/student, RM) and modelled metrics (CH₄, CO₂e) are in **visually separate cards**, and the modelled card carries the "theoretical ultimate potential; k = 0.078/yr; not actual emissions" note.

food left uneaten# 9.3 Export

`buildExport(session, scope, period)` → scoped query → `domain.aggregate` per school → validated against `ExportRow` Zod schema → CSV (UTF-8 with BOM for Excel) or JSON. Columns follow BRIEF v3 §7.3 plus `constants_version` and `generated_at`. The same schema drives a Vitest snapshot test.

Cohort per-capita is computed as **Σ grams ÷ Σ enrolment-days**, not an average of school averages (documented in `METHODOLOGY.md`).

---

food left uneaten 10. Validation and unit safety

| Layer | What it catches |
|---|---|
| Input UI | `inputmode="decimal"`, kg suffix always visible, live g preview |
| Zod (client + server, same schema) | Type, range, required fields, category sum, date not in future |
| Soft warnings (UI only) | > 50 kg/stream/day; g/student > 10× baseline |
| Database | Constraints in §7.2 |
| Domain | Branded units; `null` on divide-by-zero |

The server **never trusts** client-side validation; it re-parses every request.

---

food left uneaten 11. Environments, configuration and secrets

| Env | Vercel | Database | Who has credentials |
|---|---|---|---|
| Local | `npm run dev` | Neon **dev** branch, seeded | Developer + agent |
| Preview | Per PR | Neon branch per preview (auto-created) | Vercel only |
| Production | `main` | Neon `main` | Vercel + named maintainers only |

**Variables** (`.env.example` lists names, never values):

```
DATABASE_URL            # pooled, server only
DATABASE_URL_UNPOOLED   # migrations only
NEON_AUTH_*             # auth project keys, server only
APP_BASE_URL
```

Rules (from AGENTS.md / the five gates):
- Secrets live only in Vercel env vars and git-ignored `.env.local`. Never in code, Git, chat or any client-exposed variable (no `VITE_`/`PUBLIC_` prefix on secrets).
- The agent works against the **dev** branch only.
- Usage alerts are set on Vercel and Neon. The app makes **no paid AI calls**.

---

food left uneaten 12. CI/CD

```
feature branch ──PR──▶ GitHub Actions ──▶ Vercel Preview (+ Neon branch)
                          │ tsc --noEmit                 │ smoke test (RUNBOOK)
                          │ eslint (incl. layer rules)   │ different-model review
                          │ vitest (domain 100% lines)   ▼
                          │ build                     merge ──▶ Production
                          │ playwright smoke (on preview URL)
```

- Trunk-based: short branches, squash-merge to `main`.
- All CI checks are **required** before merge.
- Every PR description includes the Preview link and the ticket.
- A **different model** from the builder reviews the raw diff + ticket before merge.

---

food left uneaten 13. Errors, logging and observability

- Typed `AppError` (`Unauthorized`, `Forbidden`, `NotFound`, `Validation`, `Conflict`) → correct HTTP status + a polite message. Detail goes to server logs only.
- No empty `catch` blocks. A failed save shows "Not saved. Your numbers are still here. Try again." and keeps the form state.
- Structured `console` logs (JSON: route, userId hash, schoolId, outcome, ms) → Vercel logs. Sentry added at M3 if needed.
- Weekly silent-failure check during the pilot: count audits in DB vs. operating days expected.

---

food left uneaten 14. Performance, accessibility and language

- **Budget for `/log`:** < 100 KB JS gzipped, interactive in < 3 s on a mid-range Android on 4G; Lighthouse mobile performance ≥ 85 (M3 gate).
- Charts are lazy-loaded and only on dashboard routes.
- Layout tested at **360 px** width; tap targets ≥ 44 px; large numeric inputs.
- Accessible chart palette; numbers are always also shown as text.
- **Language:** all UI strings go through a small `t()` helper from day one, with `en` first. A `ms` (Bahasa Melayu) file can be added without touching components (open question in BRIEF §11).
- **Offline:** not in MVP. Fallback is the paper weighing sheet from the SOP, entered later (the logger accepts past dates). Revisit if UAT shows connectivity loss at the canteen.

---

food left uneaten 15. Security and personal data (PDPA 2010)

- **No student-level data.** Only aggregate counts (enrolment, portions) and staff emails.
- All DB access server-side; scope filters on every query (§8.2).
- HTTPS only; secure, `HttpOnly`, `SameSite=Lax` session cookies (managed by Neon Auth).
- CSRF protection on mutations via the framework's server-function mechanism + same-site cookies.
- `audit_events` records who changed what, for data-quality disputes in the pilot.
- Data ownership after the pilot (school / PPD / SWCorp) is an open question; the export format is the portability guarantee.

---

food left uneaten 16. Decision log (ADR index)

Recorded in full in `docs/DECISIONS.md`. Status at kickoff:

| ID | Decision | Status |
|---|---|---|
| ADR-001 | Framework: TanStack Start (book stack) vs Next.js (BRIEF v3) | **Proposed: TanStack Start**, confirm at kickoff |
| ADR-002 | DB + auth: Neon + Neon Auth vs Supabase | **Proposed: Neon + Neon Auth** |
| ADR-003 | Storage units: integer grams + integer sen | Accepted |
| ADR-004 | Derived metrics computed on read, not stored | Accepted |
| ADR-005 | Methane annualisation basis: 190 days default, 365 traceability test | Proposed (BRIEF v3 §6.1 #1) |
| ADR-006 | `GWP_CH4 = 25`, shown as assumption | Proposed (§6.1 #2) |
| ADR-007 | Drop the unexplained "0.53 m³ CH₄/day avoided" figure | Proposed (§6.1 #3) |
| ADR-008 | Per-school RM formula = cohort RM/day ÷ 10 × 190 | Proposed (§6.1 #4) |
| ADR-009 | Only landfill-pathway kg counts toward CH₄ potential | Proposed (§6.1 #5) |
| ADR-010 | Invite-only accounts; no self-sign-up | Proposed |
| ADR-011 | Region: Singapore for both Vercel and Neon | Proposed |
| ADR-012 | No offline mode in MVP; paper fallback | Proposed |

ADR-003 to ADR-009 must be **Accepted before M1's fixtures are frozen** (M0).

---

food left uneaten 17. Milestone mapping

| Milestone | Architecture delivered |
|---|---|
| **M0 Decisions locked** | ADR-001…012 accepted; `AGENTS.md`, one-page `BRIEF.md`, `METHODOLOGY.md`, `DATA-MODEL.md` split out |
| **M1 Repo, engine, skeleton** | Repo + CI with layer lint rules; `src/domain` complete with golden fixtures green; Neon dev branch; hello page live on Vercel production |
| **M2 Core flows on Preview** | `schema.ts` + first migration; seed of 10 demo schools; auth + memberships; `/log`, `/diversion`, `/schools/:id`; access-rule test suite |
| **M3 Pilot-ready** | `/dashboard` with KPI + FWI index; `/export` validated against §9.3; `/sop`; `/admin/users`; Playwright smoke in CI; Lighthouse ≥ 85; backup + rehearsed restore; RUNBOOK complete |
| **M4 Capstone package** | Architecture and methodology diagrams exported for the paper; data dictionary final |

---

food left uneaten 18. Explicitly not in this architecture (and when to revisit)

| Not built | Because | Revisit when |
|---|---|---|
| Smart-scale / IoT ingestion | Manual entry takes < 60 s | > 50 schools, or UAT shows entry errors persist |
| National KPM SSO | Pilot is 10–15 schools | Ministry adoption beyond one district |
| Background jobs / queues | All work fits in one request | Exports exceed function time limits |
| Stored aggregates / materialised views | Pilot data is tiny (≈ 15 schools × 190 days) | Dashboard p95 > 1 s |
| First-order-decay methane model | Needs multi-year data; disclaimer suffices | Phase 4 policy work |
| Student accounts / LMS | Phase 2 scope | After pilot evaluation |
| Offline / PWA sync | Adds conflict-resolution complexity | UAT shows no signal at canteens |
