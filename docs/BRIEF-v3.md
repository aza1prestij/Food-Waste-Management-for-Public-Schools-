# BRIEF.md — School Canteen Food Waste Baseline Platform (SDG 12.3.1(b))

> **Status:** Reference spec · **Version:** v3 (supersedes `BRIEF-v2.md`; purpose and scope now in the one-page `docs/BRIEF.md`) · **Date:** 3 Dec 2026
> **Capstone:** Sustainability Ecosystem Framework for Food Waste in Malaysian Public Schools

> ⚠️ **Superseded in part (3 Dec 2026).** Use this file as follows:
> - **MVP scope (ADR-016):** the MVP is **Phase 1 only**: logging, result card, school dashboard and CSV export, for 1–3 schools over one term. Diversion (Phase 3), cohort dashboard, JSON export and the rest wait for v1.1. See `ARCHITECTURE.md` §1.1. Where §3–4 below say otherwise, §1.1 wins.
> - **§5 Architecture & Stack** and **§7 Data Model** are **superseded by `ARCHITECTURE.md` v0.3**. Where they differ (Next.js vs TanStack Start, Auth.js/Supabase vs Neon Auth, kg columns vs integer grams + snapshots, `users` vs `memberships`), `ARCHITECTURE.md` wins.
> - **§6.3 "Validation" fixture** now lives in `src/schemas/fixtures.test.ts`, not in the domain module (ADR-015).
> - **§1–4** are replaced by the one-page `docs/BRIEF.md` (MVP-02). Kept here for background.
> - **§6 and §10** (formulas, constants, sources) remain the formula reference for the MVP; `docs/METHODOLOGY.md` replaces them in v1.1. Baseline rule: see ADR-013 in `ARCHITECTURE.md` §6.2.
> - **§8 Milestones**: use `ARCHITECTURE.md` §17 and `TICKETS.md`.

---

## 1. Problem & Product Goal

**Problem.** Food waste is **44.5%** of Malaysia's municipal solid waste (**1.38 kg/person/day**, ~**80%** landfilled), yet school canteens have no standard way to measure it. Direct weighing across 10 Hulu Selangor school canteens found **101.3 kg/day** (**12.2 g/student/day**, **6.4 g/portion/day**). **17.4%** of food input was wasted, and **48%** of that (48.4 kg/day) was pre-consumer kitchen waste. That is about **RM3,720 per school per year** in lost food value. Awareness is not the bottleneck (81% of primary pupils, 72% of secondary pupils and 91% of teachers already see waste reduction as important). The gaps are **measurement, prevention and value recovery**, plus a missing food-service data layer for **SDG Indicator 12.3.1(b)** (UNEP Food Waste Index).

**Product goal.** A lean, mobile-first **TypeScript web app** (GitHub → Vercel) that digitises the framework's two data-heavy phases:

- **Phase 1 – Baseline Quantification:** daily pre-consumer and post-consumer weighing per school.
- **Phase 3 – Value Recovery Logging:** compost/BSFL diversion, bio-fertiliser output, revenue against cost.

…and turns them into standardised SDG 12.3.1(b) metrics, cohort dashboards and Food Waste Index Level 2 exports for a **10–15 school pilot district**.

**Core loop.**
`Weigh at canteen → log on phone → validate (Zod) → compute metrics (pure TS engine) → dashboard vs. baseline & KPIs → export CSV/JSON`

---

## 2. Users

| Role | Needs | Access in MVP |
|---|---|---|
| **Field Officer / Canteen Operator** | Logs weights in < 60 s beside the scale; split pre- and post-consumer; diversion pathway | Logger for assigned school(s) |
| **School Sustainability Coordinator (teacher)** | School trends, progress to KPIs, compost economics | Own school: log, view, export |
| **Programme Lead / Policy Reviewer** (PPD, SWCorp/JPSPN, KPM) | Cohort-level SDG 12.3.1(b) baseline, comparable across schools | All schools in cohort, read and export |

---

## 3. Primary Workflows (Happy Paths)

1. **Daily Audit Entry (Hulu Selangor protocol)**
   Select school (pre-filled enrolment, portions and Act 672 status) → date → pre-consumer kg → post-consumer plate kg (optional: staple, vegetable, protein, other) → food input kg (optional) → disposal pathway (landfill / aerobic compost / BSFL / other) → save → instant result card (g/student, g/portion, % input lost, RM lost, CH₄ potential).
2. **Diversion & Waste-to-Wealth Log (Bangi model)**
   Log kg diverted, bio-fertiliser kg produced, kg sold × price, and the period's operating/lease cost → net margin.
3. **Dashboard & Export**
   School and cohort cards against the **12.2 g/student/day** baseline, the **20% plate-waste KPI** (two terms) and the **50% SDG 12.3 trajectory** → one-click **FWI Level 2 CSV/JSON** export.

---

## 4. Scope

### In scope (MVP)
- **School registry:** name, district, state, Act 672 status (derived from state), school level (primary/secondary), enrolment, average daily portions, recovery setup (none / leased composter / drum / BSFL), baseline period.
- **Waste audit logger:** mobile form, kg only, live g-conversion preview, defaults pre-filled from the registry, any number of audit days (no streaks).
- **Calculation engine:** a pure, framework-free TS module (see §6) with 100% unit-test coverage on formulas.
- **Diversion log:** kg diverted, output kg, sales, costs.
- **Dashboards:** per-school and cohort views; trend over time; KPI progress.
- **Export:** CSV and JSON with FWI Level 2 fields (§7.3).
- **Embedded SOP:** weighing steps, stream separation, portion right-sizing reminders, Act 672 segregation categories.
- **Lightweight auth:** email magic-link or invite-only accounts with role + school assignment.

### Out of scope (post-MVP backlog)
- National KPM SSO / all 10,220 schools.
- IoT / Bluetooth smart-scale integration.
- Phase 2 student LMS, Eco-Warrior gamification, pre/post quiz engine.
- Bio-fertiliser marketplace and logistics.
- First-order-decay (FOD) multi-year methane simulation.
- Phase 4 policy-document generation.

---

## 5. Architecture & Stack

> **Superseded by `ARCHITECTURE.md` v0.3 (§3–§5).** Kept for history only.

| Layer | Choice |
|---|---|
| Language | TypeScript, `strict: true`, no `any` in `domain/` |
| Framework | Next.js (App Router) + React; Server Actions for writes |
| Validation | Zod schemas shared by forms, actions and the export |
| DB | Serverless Postgres (Neon or Supabase via Vercel integration); typed ORM (Drizzle recommended) |
| Auth | Auth.js / Supabase Auth, magic link |
| UI | Tailwind; mobile-first; large numeric inputs |
| Charts | Recharts (or similar), accessible palette |
| Tests | Vitest (domain + schemas); Playwright smoke test for the logger flow |
| CI | GitHub Actions: `tsc --noEmit`, ESLint, Vitest, build. Required before merge |
| Hosting | Vercel: Preview per PR, Production from `main`; env vars per environment, documented in `.env.example` |

### Proposed repo layout
```
/app                 # routes: /log, /schools, /dashboard, /export, /sop
/src/domain          # PURE: constants.ts, metrics.ts, methane.ts, economics.ts, fwi.ts (+ *.test.ts)
/src/schemas         # Zod: school, audit, diversion, export
/src/db              # schema.ts, migrations, queries
/src/components      # forms, cards, charts
/docs                # SOP.md, DECISIONS.md, data-dictionary.md
BRIEF.md
```
**Rule:** `src/domain` imports nothing from Next, React or the DB. Every formula and constant lives there.

---

## 6. Calculation Engine — Formula Spec

All inputs are in **kg**; outputs show g where noted. `D` = number of audit days with data (operating days only).

| Metric | Formula | Benchmark |
|---|---|---|
| Total waste / day | `W = pre + post` | 10.13 kg/school (101.3 / 10) |
| Pre-consumer share | `pre / W` | 47.8% |
| Per capita | `W / enrolment` → ×1000 for g | **12.2 g/student/day** |
| Per portion | `W / portions` → ×1000 for g | **6.4 g/portion/day** |
| Input loss ratio | `W / foodInput` (only if input given) | **17.4%** |
| Annualised per student | `perCapita_kg × SCHOOL_DAYS` | 2.32 kg/student/yr |
| Economic loss / day | `W × VALUE_PER_KG` | RM19.58/school/day |
| Economic loss / year | `lossPerDay × SCHOOL_DAYS` | **RM3,719.82/school/yr** |
| Methane potential / day | `W_landfilled × L0 / 1000` (m³ CH₄) | **0.60 m³/day** |
| Methane mass | `m³ × CH4_DENSITY` | — |
| CO₂e | `kg CH₄ × GWP_CH4 / 1000` (t) | see §6.1 |
| CH₄ avoided | `W_diverted_aerobic × L0 / 1000` | see §6.1 |
| Diversion rate | `W_diverted / W` | — |
| Compost yield | `output_kg / diverted_kg` | 38.7% (131.5 / 339.5) |
| Net margin | `sold_kg × PRICE_PER_KG − operatingCost` | RM1,076 vs RM633.33 per month |
| KPI progress | `1 − current_perCapita / baseline_perCapita` | target ≥ 20% (plate waste), 50% by 2030 |
| FWI index | `current_perCapita / baseline_perCapita × 100` | — |

### 6.1 ⚠️ Decisions needed before Milestone 1 tests are frozen
1. **Methane annualisation basis.** The paper's **157 kg CH₄ → 3.9 t CO₂e/school/yr** only works with **365 days** of waste at GWP 25. On the **190 school-day** basis used everywhere else, the figure is **≈ 82 kg CH₄ → 2.05 t CO₂e/school/yr**.
   **Recommendation:** use 190 days in the engine. Keep a test that reproduces the paper's 3.9 t with `days = 365` so the citation stays traceable, and correct the paper.
2. **GWP for CH₄.** The paper cites 21–25 (AR2/AR4). AR5 = 28 and AR6 = 27.9. **Recommendation:** constant `GWP_CH4 = 25` to match the paper, shown in the UI as an assumption, and configurable.
3. **"0.53 m³ CH₄/day avoided"** has no derivation in the drafts. The engine computes avoided CH₄ from the kg actually diverted; the 0.53 figure is dropped unless a source is found.
4. **Per-school annual RM formula.** The paper writes `RM195.78/day × 190 = RM3,719.8/school/yr`. RM195.78 is the 10-school total, so the correct formula is `RM195.78 ÷ 10 × 190`. The number is right but the formula is wrong; fix the paper.
5. **Pathway for CH₄ calc.** Only the kg logged as *landfill* counts toward methane potential. Diverted kg counts toward avoided CH₄.

### 6.2 Constants (`src/domain/constants.ts`)
```ts
export const SCHOOL_DAYS_PER_YEAR = 190;
export const VALUE_PER_KG_RM = 1.93;          // 195.78 / 101.3
export const L0_M3_PER_MG = 59.38;            // localised Lo, cooked food waste
export const BMP_ML_CH4_PER_G_VS = 328.39;    // reference only
export const CH4_DENSITY_KG_PER_M3 = 0.717;
export const GWP_CH4 = 25;                    // see §6.1 #2
export const DECAY_K_PER_YEAR = 0.078;        // disclaimer text only (no FOD in MVP)
export const COMPOST_PRICE_RM_PER_KG = 10;
export const COMPOSTER_LEASE_RM_PER_MONTH = 633.33;
export const BASELINE_G_PER_STUDENT_DAY = 12.2;
export const BASELINE_G_PER_PORTION_DAY = 6.4;
export const BASELINE_INPUT_LOSS = 0.174;
export const KPI_PLATE_WASTE_REDUCTION = 0.20;
export const SDG_12_3_REDUCTION_2030 = 0.50;
export const ACT_672_STATES = [
  'Johor','Melaka','Negeri Sembilan','Pahang','Kedah','Perlis',
  'WP Kuala Lumpur','WP Putrajaya'
] as const; // verify against current SWCorp list before release
```

### 6.3 Golden test fixtures (must pass in CI)
| Fixture | Input | Expected |
|---|---|---|
| Hulu Selangor cohort | W = 101.3 kg, RM 195.78, 10 schools | RM/kg = 1.93 (±0.005); RM/school/yr = 3,719.82 |
| Per-school CH₄ | W = 10.13 kg landfilled | 0.6015 m³/day (±0.001) |
| Paper CO₂e (traceability) | 0.6015 m³ × 365 d, GWP 25 | 3.94 t CO₂e (±0.05) |
| Engine CO₂e (default) | 0.6015 m³ × 190 d, GWP 25 | 2.05 t CO₂e (±0.05) |
| Per student annual | 12.2 g × 190 | 2.318 kg |
| Bangi compost | 339.5 kg in → 131.5 kg out, RM10/kg | yield 38.7%; revenue RM1,315 |
| Validation | negative kg, kg > 500/day, enrolment = 0 | rejected by Zod *(lives in `src/schemas/fixtures.test.ts`, ADR-015)* |

---

## 7. Data Model

> **Superseded by `ARCHITECTURE.md` v0.3 (§7) and, in v1.1, `docs/DATA-MODEL.md`.** Storage is integer grams / sen with daily snapshots; users are linked via `memberships`. §7.3 export columns remain the reference until DATA-MODEL.md exists (plus `baseline_source`, `constants_version`, `generated_at`).

### 7.1 Tables
- **`schools`**: `id, name, district, state, act672 (bool, derived), level ('primary'|'secondary'), enrolment, avg_daily_portions, recovery_setup, baseline_start, baseline_end, cohort_id, created_at`
- **`waste_audits`**: `id, school_id, audit_date, pre_consumer_kg, post_consumer_kg, post_staple_kg?, post_vegetable_kg?, post_protein_kg?, post_other_kg?, food_input_kg?, pathway ('landfill'|'aerobic_compost'|'bsfl'|'other'), enrolment_present?, portions_served?, notes?, created_by, created_at` — unique (`school_id, audit_date`)
- **`diversion_logs`**: `id, school_id, period_start, period_end, diverted_kg, output_kg, sold_kg, price_per_kg, operating_cost_rm, method, created_by`
- **`users`**: `id, email, role ('field'|'coordinator'|'lead'), school_ids[]`
- **`cohorts`**: `id, name, district, start_date`

### 7.2 Validation rules (Zod)
- All weights in kg, ≥ 0, with a soft warning above 50 kg/stream/day and a hard cap at 500.
- Show a "Did you mean grams?" prompt if the computed g/student is more than 10× the baseline.
- `post_*` categories, if entered, must sum to ≤ `post_consumer_kg`.
- Daily headcount and portions default from the registry and can be overridden per day.

### 7.3 Export (FWI Level 2-aligned)
`school_id, school_name, state, act672, level, period_start, period_end, operating_days, total_kg, pre_consumer_kg, post_consumer_kg, kg_per_day, kg_per_capita_day, kg_per_capita_year, kg_per_portion_day, input_loss_ratio, composition_staple/veg/protein/other, rm_loss_period, rm_loss_annualised, diverted_kg, diversion_rate, ch4_m3_potential, co2e_t_potential, ch4_m3_avoided, method_notes, constants_version`

---

## 8. Milestones & Acceptance Criteria

> **Superseded by `ARCHITECTURE.md` v0.3 §17 and `TICKETS.md` (16 MVP tickets).** Kept for history.

| # | Milestone | Done when… |
|---|---|---|
| **M0** | Decisions locked | §6.1 items 1–5 resolved and recorded in `docs/DECISIONS.md` |
| **M1** | Repo, engine and skeleton | Repo on GitHub; `src/domain` with every §6.3 fixture green; CI blocks merge on fail; Vercel production URL live (hello page) |
| **M2** | Core flows on Preview | School registry CRUD; audit logger saves and shows the result card on a 360-px phone; diversion log; per-school dashboard; seeded with 10 demo schools matching the Hulu Selangor totals |
| **M3** | Pilot-ready release | Cohort dashboard with KPI and FWI index; CSV and JSON export validated against §7.3; SOP page; auth and roles; Lighthouse mobile performance ≥ 85; merged to `main` |
| **M4** | Capstone package | Demo video/walkthrough; data dictionary; methodology note (measured vs. theoretical); updated framework paper with the §6.1 corrections |

**Definition of done (every PR):** types pass · tests pass · Preview link in the PR · any new formula or constant has a test and a citation comment.

---

## 9. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| g vs. kg and stream mix-ups at the scale | kg-only inputs, live g preview, outlier prompt, pre-filled defaults |
| Theoretical CH₄ read as actual emissions | Label "theoretical ultimate potential"; show the k = 0.078/yr disclaimer; keep measured and modelled metrics in separate cards |
| Scope creep into Phases 2 and 4 | Hard MVP boundary; post-MVP items go to the GitHub backlog with a `phase-2` / `phase-4` label |
| Term breaks and disruptions cut audit windows | Averages computed per operating day; no streaks; periods are flexible |
| Two-study evidence base (Selangor only) | Benchmarks shown as references, not targets; the pilot's own baseline replaces them once ≥ 10 audit days exist |
| Regulatory asymmetry outside Act 672 states | Act 672 flag per school; segregation guidance labelled mandatory or voluntary accordingly |
| Personal data (PDPA 2010) | No student-level data; aggregate counts only; staff emails only |

---

## 10. Evidence Constants & Sources

- **National:** 1.38 kg/person/day; 16,687.5 t/day; 44.5% of MSW; ~80% landfilled; ~70% wet fraction; Act 672 in 6 states + 2 FTs — *Nazibudin, Sabri & Manaf (2025); SWCorp*.
- **Hulu Selangor (10 canteens):** 101.3 kg/day; 48.4 kg/day pre-consumer; 12.2 g/student/day; 6.4 g/portion/day; 82.6% served / 17.4% wasted; RM195.78/day — *LeapSpace extract; Kasavan et al. (2021)*.
- **Bangi pilot:** 339.5 kg → 131.5 kg bio-fertiliser in 38 days; RM1,315 at RM10/kg; lease RM633.33/month; projected RM1,076/month — *Bathmanathan, Rajadurai & Alahakone (2023), Heliyon*.
- **Methane:** BMP 328.39 ml CH₄/g VS; L₀ 59.38 m³/Mg; k = 0.078/yr — *Yasim & Buyong (2023); Yasim et al. (2025)*. Landfills = 53% of national CH₄ — *Abushammala et al. (2010)*.
- **SDG:** Target 12.3, Indicator 12.3.1(b) Food Waste Index (UNEP custodian); index = current per-capita ÷ baseline × 100.
- **Programme KPIs:** ≥ 20% plate-waste reduction per capita within two terms; 50% reduction by 2030.

---

## 11. Open Questions (for team / supervisor)
1. Pilot district: Hulu Selangor (same as the baseline study) or a fresh district for external validity?
2. Who owns the data once the pilot ends (school, PPD or SWCorp)? This affects hosting and the export format.
3. Bahasa Melayu UI at launch, or English first with BM strings in M3?
4. ~~Neon or Supabase (Supabase bundles auth and storage; Neon is lighter)?~~ → ADR-002 (proposed: Neon + Neon Auth).
