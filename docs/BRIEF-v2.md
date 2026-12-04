# MVP Brief: Malaysian School Canteen Food Waste & SDG 12.3.1(b) Baseline Platform

> Superseded by `docs/BRIEF-v3.md` (full spec) and the one-page `docs/BRIEF.md`. Kept for history.

## 1. Core Problem & MVP Goal
- **Problem:** Food waste makes up **44.5%** of Malaysia's municipal solid waste (MSW) at **1.38 kg/person/day** (`~80%` landfilled), yet school-level food waste remains unquantified and unmanaged. Direct weighing across 10 public school canteens in Hulu Selangor measured **101.3 kg/day** (**12.2 g/student/day**, **6.4 g/portion/day**, and **17.4%** of total food input lost—nearly half of it pre-consumer kitchen waste at **48.4 kg/day**). Across a 190-day school year, each school loses roughly **RM3,720/year** (**RM195.78/day** across 10 canteens at **RM1.93/kg**, or **RM4.50/student/year**) and generates ~**3.9 t CO2e/year** in theoretical landfill methane potential (`0.60 m3 CH4/day` at `328.39 ml CH4/g VS` and `Lo = 59.38 m3/Mg`). While **81%** of primary pupils, **72%** of secondary pupils, and **91%** of teachers recognize the importance of reducing waste, schools lack a standardized measurement protocol aligned with **SDG Target 12.3** and **UNEP Indicator 12.3.1(b) (Food Waste Index)**—especially outside the six states and two federal territories enforcing **Act 672**.
- **MVP Goal:** Build a lean, end-to-end **TypeScript** web application (hosted on **GitHub** and deployed on **Vercel**) that digitizes **Phase 1 (Baseline Quantification)** and **Phase 3 (Value Recovery Logging)** of the 24-month intervention framework—allowing a 10–15 school pilot district to log daily pre-consumer and post-consumer canteen waste, calculate standardized **SDG 12.3.1(b)** metrics (`kg/day`, `kg/capita/day`, `kg/portion/day`, RM loss, and theoretical methane/CO2e avoided), and export Food Waste Index Level 2 datasets.
- **Core Loop:** School coordinator or field officer logs daily pre-consumer (kitchen) and post-consumer (plate/vegetable) waste weights + student/portion counts → TypeScript engine validates inputs and computes `kg/capita/day`, `kg/portion/day`, RM value loss (`RM1.93/kg`), and landfill methane avoidance → Pilot dashboard tracks progress toward the **20% plate-waste reduction** and **50% SDG 12.3 reduction** targets and exports clean CSV/JSON datasets.

---

## 2. Target Users & Primary Workflows
- **Primary Users:**
  1. **School Sustainability Coordinator / Teacher (Pilot Cohort — 10–15 Schools):** Records daily canteen weighing audits, monitors pre/post-awareness and waste trends, and tracks school-level diversion.
  2. **Field Officer / Canteen Operator:** Submits fast daily post-service weights split into **pre-consumer (kitchen)** vs. **post-consumer (plate waste)** streams, plus composting/biogas diversion weights.
  3. **Program Lead / Policy Reviewer (District Education Office, SWCorp/JPSPN, KPM):** Reviews aggregated pilot district baselines (`kg/capita/day`, `kg/portion/day`) structured for **SDG 12.3.1(b)** reporting.

- **Core Happy-Path Workflows:**
  1. **Direct-Weighing Audit Entry Flow (Hulu Selangor Protocol):**
     - User selects pilot school (pre-configured with student enrollment, meal portions served, and Act 672 state status) and audit date.
     - Enters **pre-consumer waste (kg)**, **post-consumer plate waste (kg)** (with optional category note such as staple vs. vegetable), total food input (optional, to compute `% input wasted` against the `17.4%` benchmark), and **diversion pathway** (landfill vs. aerobic composting / BSFL).
     - TypeScript engine validates values via Zod, persists the entry, and immediately calculates `kg/day`, `kg/capita/day` (`g/student/day`), `kg/portion/day` (`g/portion/day`), economic value loss (`RM1.93/kg`), and theoretical `CO2e` impact.
  2. **Waste-to-Wealth & Compost Diversion Flow (Bangi Model):**
     - For schools running on-site composting (leased aerobic composter or garden drum/BSFL), user logs kg diverted to compost, bio-fertilizer produced (kg), and local revenue (`RM10/kg` reference benchmark) against monthly lease/operating cost (`RM633.33/month`).
  3. **SDG 12.3.1(b) Baseline Dashboard & Export Flow:**
     - Coordinator views school and cohort summary cards comparing current `kg/capita/day` against the `12.2 g/student/day` baseline, the **20% two-term plate-waste reduction KPI**, and the **50% SDG 12.3 halving trajectory**.
     - One-click export generates a clean **Food Waste Index Level 2 CSV/JSON dataset** (`kg/day`, `kg/capita/day`, `kg/portion/day`, composition, RM value loss, diversion rate).

---

## 3. MVP Scope

### In Scope (Must Have for MVP)
- **Pilot School Registry & Configuration:** Store school metadata (school name, district/state, Act 672 statutory status, active pupil count, average daily meal portions, and recovery setup).
- **Pre- & Post-Consumer Waste Logger:** Mobile-friendly TypeScript form capturing daily pre-consumer kitchen waste (kg), post-consumer plate waste (kg), food input (kg), and disposal/composting pathway.
- **Standardized SDG 12.3.1(b) & Impact Calculation Engine:** Pure TypeScript domain module computing:
  - Per-capita generation (`kg/capita/day`, `g/student/day`, and annualized `kg/student/year` over 190 school days)
  - Per-portion generation (`kg/portion/day` and `g/portion/day`, benchmarked against `6.4 g/portion/day`)
  - Input loss ratio (`% of food input wasted`, benchmarked against `17.4%`)
  - Economic loss (`RM1.93/kg` benchmark, daily RM loss, and annualized RM/school/year)
  - Theoretical landfill methane (`m3 CH4/day` at `328.39 ml CH4/g VS`, `Lo = 59.38 m3/Mg`) and `CO2e` avoided via aerobic diversion (`~0.53 m3 CH4/day` per school)
  - Waste-to-wealth tracking (kg diverted, bio-fertilizer kg, and `RM10/kg` revenue vs. `RM633.33/month` lease cost)
- **Pilot Cohort Dashboard & CSV Export:** Single-page summary per school and across the 10–15 school pilot district with downloadable CSV aligned to UNEP Food Waste Index Level 2 fields.
- **Digital Quantification Protocol & Canteen SOP Reference:** Embedded quick-reference guide covering the Hulu Selangor weighing steps, portion right-sizing reminders (primary vs. secondary), and Act 672 source-segregation categories.

### Out of Scope (Deferred Post-MVP)
- **National Multi-Tier SSO / KPM Integration:** Full Ministry of Education authentication across all 10,220 schools (MVP uses lightweight pilot coordinator access).
- **Hardware / Smart Scale IoT Integration:** Direct Bluetooth/Wi-Fi telemetry from platform scales (MVP uses manual weight entry after platform scale weighing).
- **Full Student Eco-Warrior LMS & Pre/Post Quiz Engine:** Gamified student accounts, interactive curriculum modules, and automated student survey grading (Phase 2).
- **Automated Supply-Chain / Bio-Fertilizer Marketplace:** External buyer ordering and logistics matching.
- **Complex Multi-Year Actuarial / Decay Modeling:** Full first-order decay (`k = 0.078/year`) time-series simulators (MVP displays clear theoretical ultimate potential with methodological disclaimer).

---

## 4. Technical Architecture & Delivery Stack
- **Language & Application Stack:**
  - **TypeScript (`strict: true`):** Strict end-to-end typing across domain calculation formulas, Zod validation schemas, API routes, and UI components.
  - **Framework:** Next.js (App Router) + React for fast server-rendered dashboards and lightweight mobile-first forms.
  - **Database & Persistence:** Managed serverless Postgres (e.g., Neon/Supabase on Vercel) with typed schema/queries for `schools`, `waste_audits`, and `compost_logs`.
- **Source Control & CI (GitHub):**
  - Trunk-based PR workflow targeting `main`.
  - GitHub Actions CI required before merge: `tsc --noEmit` (strict typecheck), ESLint, and **unit tests** verifying every SDG 12.3.1(b), RM loss, and methane conversion formula against paper benchmarks.
- **Hosting & Deployment (Vercel):**
  - Git-connected Vercel project with automatic **Preview Deployments** per pull request and **Production Deployments** from `main`.
  - Scoped environment variables across **Development**, **Preview**, and **Production** documented in `.env.example`.
- **Key MVP Constraints:**
  - **Canteen-Ready Mobile UX:** Field officers and teachers log weights directly beside canteen weighing stations on smartphones; forms must load fast on mobile data and prevent unit mix-ups (`kg` vs `g`).
  - **Scientific & Methodological Fidelity:** Calculation outputs must clearly distinguish measured direct-weighing metrics (`kg/capita/day`, `RM1.93/kg`) from theoretical methane potentials (`3.9 t CO2e/school/year` ultimate potential) and display the 190-school-day annualization assumption.

---

## 5. MVP Ship Plan & Key Risks

### Ship Milestones
- **Milestone 1 — Repo, Formula Engine & Vercel Skeleton:** GitHub repo initialized with TypeScript (`strict: true`), tested pure-TypeScript calculation module matching paper constants, GitHub CI active, and initial deploy live on Vercel.
- **Milestone 2 — Core Audit & Diversion Flows on Preview URL:** School profile setup, pre/post-consumer daily weighing logger, Bangi compost/revenue tracker, and school summary view working end-to-end on a Vercel Preview deployment.
- **Milestone 3 — Pilot-Ready Release (10–15 School Cohort):** Cohort aggregation dashboard, Food Waste Index Level 2 CSV export, and embedded Hulu Selangor/Act 672 SOP guide verified on mobile and merged to `main`.

### Top MVP Risks & Mitigations
- **Unit & Stream Entry Errors During Canteen Audits** (confusing grams with kilograms or omitting student headcount/portions) → *Mitigation:* Enforce strict Zod schemas in `kg`, display live converted `g/student/day` preview on input, and pre-fill school enrollment/portion defaults.
- **Scope Creep Across the 4-Phase Roadmap** (attempting to build Phase 2 curriculum portals and Phase 4 national policy engines in v1) → *Mitigation:* Strictly bound MVP to **Phase 1 baseline data capture** + **Phase 3 compost logging**; track Phase 2/4 items in a post-MVP GitHub backlog.
- **School Term Disruptions Shortening Audit Windows** (as noted in the Bangi pilot) → *Mitigation:* Support flexible daily or multi-day audit logging without rigid streak locks, computing accurate per-operating-day averages.

---

## 6. Reference Constants & Evidence Benchmarks (Embedded in Codebase)
- **National Context:** `1.38 kg/person/day` MSW food waste (`16,687.5 t/day`); `44.5%` share of MSW; `~80%` landfilled; `~70%` wet organic fraction; **Act 672** enforced in 6 states + 2 federal territories.
- **Hulu Selangor Canteen Baseline (10 Schools):** `101.3 kg/day` total (`48.4 kg/day` pre-consumer kitchen waste); `12.2 g/student/day` (`~2.3 kg/student/year` over 190 school days); `6.4 g/portion/day`; `17.4%` of food input wasted (`82.6%` served); `RM1.93/kg` value loss (`RM195.78/day` across 10 canteens, `~RM3,720/school/year`, `RM4.50/student/year`).
- **Bangi Value-Recovery Benchmark:** `339.5 kg` waste → `131.5 kg` bio-fertilizer over 38 days sold at `RM10/kg` (`RM1,315` realized; `RM1,076/month` projected revenue vs. `RM633.33/month` composter lease).
- **Climate Parameters:** Cooked food waste BMP = `328.39 ml CH4/g VS`; `Lo = 59.38 m3/Mg`; theoretical generation = `~0.60 m3 CH4/day` (`157 kg CH4/year` or `3.9 t CO2e/school/year`; `~0.53 m3 CH4/day` avoided via aerobic composting; `k = 0.078/year` slow decay note).
- **Programme KPIs:** **20%** plate-waste reduction per capita within two school terms (Phase 2); **50%** reduction by 2030 (**SDG Target 12.3 / Indicator 12.3.1(b)**).
