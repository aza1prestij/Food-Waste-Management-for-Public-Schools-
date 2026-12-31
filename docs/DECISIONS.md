# DECISIONS.md: architecture decision log

Status as of 4 Dec 2026, when the first real build was made. "Accepted" means the code implements it; any of these can be reopened.

| ID | Decision | Status | Where in code |
|---|---|---|---|
| ADR-001 | Framework: **Next.js 16 (App Router)** rather than TanStack Start | Accepted (team asked the builder to choose). Most mature on Vercel; matches BRIEF v3. Domain, schemas and db stay framework-free, so a swap only touches `src/app` | `src/app` |
| ADR-002 | DB + auth: **Neon Postgres + Neon Auth (Managed Better Auth)**, magic link | Accepted | `src/server/auth.ts`, `src/server/neon-auth.ts` |
| ADR-003 | Storage units: integer grams + integer sen | Accepted | `src/domain/units.ts`, `src/db/schema.ts` |
| ADR-004 | Derived metrics computed on read, never stored | Accepted | `src/domain/audit.ts` `summarise()` |
| ADR-005 | Methane annualisation: **190 school days** by default; a test reproduces the paper's 3.94 t with 365 days | Accepted (BRIEF §6.1 #1) | `src/domain/methane.ts`, `fixtures.test.ts` |
| ADR-006 | `GWP_CH4 = 25` (AR4), shown in the UI as an assumption | Accepted (§6.1 #2) | `src/domain/constants.ts` |
| ADR-007 | Drop the unexplained "0.53 m³ CH₄/day avoided" figure; avoided CH₄ is computed from kg actually diverted | Accepted (§6.1 #3) | `methaneAvoidedM3()` |
| ADR-008 | Per-school RM formula = cohort RM/day ÷ 10 × 190 (= RM3,719.82); the paper's formula needs the ÷ 10 | Accepted (§6.1 #4) | `perSchoolAnnualSen()` |
| ADR-009 | Only landfill-pathway kg counts toward CH₄ potential | Accepted (§6.1 #5) | `summarise()` |
| ADR-010 | Invite-only accounts. A lead adds an email + role + school; anyone can request a magic link, but only invited emails get access | Accepted | `memberships` table, `checkInvited` |
| ADR-011 | Region: Singapore for both Vercel (`sin1`) and Neon (`aws-ap-southeast-1`) | Accepted | `vercel.json` |
| ADR-012 | Compost **and BSFL** both count as "diverted" (diversion rate, avoided CH₄); "other" does not | Accepted (new) | `isDiverted()` |
| ADR-013 | Cohort per-capita = Σ grams ÷ Σ enrolment-days (not an average of school averages) | Accepted | `summarise()` |
| ADR-014 | "Expected school days" = weekdays for the school's state (Fri–Sat weekend in Kedah, Kelantan, Terengganu). Public and school holidays are not modelled yet, so completeness is a lower bound | Accepted (new) | `src/domain/calendar.ts` |
| ADR-015 | "This term" = from the cohort start date to today until real term dates are added | Accepted (new) | `resolvePeriod()` |
| ADR-017 | Programme leads add schools to their cohort and can edit any school profile in it (someone has to own the registry); coordinators edit only their own school | Accepted (new) | `createSchool()`, `assertCanEditSchool()` |
| ADR-016 | No chart library: weekly trend is plain SVG to keep pages light | Accepted (new) | `src/components/trend-chart.tsx` |

| ADR-018 | Act 672 status is per school: defaults from the state, can be overridden. Selangor is adopting the Act council by council (Cabinet approval Jul 2026) | Accepted (new) | `SchoolFields.act672`, `act672.ts` |
| ADR-020 | "Expected school days" exclude the KPM 2027 term breaks for the school's group (A: Kedah, Kelantan, Terengganu; B: others). Dates from the KPM circular of 2 Oct 2026, as reported by multiple sites | Accepted (new) | `SCHOOL_BREAKS` in `calendar.ts` |
| ADR-019 | Pilot cohort starts with the 2027 school session (4 Jan 2027, KPM calendar) | Accepted (new) | production cohort |
| ADR-024 | The peels, bones and shells weight is required on every daily entry, not only on sorting days (project owner, 31 Dec 2026). 0 is allowed. The column stays nullable for rows without the weight, but there is no way to save one: production had no entries when this rule began | Accepted (new) | `AuditInput`, `/log`, `/sop` |
| ADR-023 | Staff weigh the tubs of peels, bones and shells, not the avoidable food: the tub is filled as they sort, so nobody picks through a mixed bin. The form subtracts it from kitchen + plate and still stores `avoidable_g`, so there is no schema change | Accepted (new) | `avoidableFromTubsG()`, `/log`, `/sop` |
| ADR-022 | One set of waste terms, matched to SWCorp's 2022 waste composition study: pre-consumer (kitchen) + post-consumer (plate) = total food waste; avoidable + unavoidable = the same total. SWCorp also says "edible/inedible"; the app does not. Export keeps the existing `pre_/post_consumer_kg` column names | Accepted (new) | `/sop`, `/log`, export |
| ADR-021 | Avoidable waste is one daily weight across both bins (required since ADR-024); null means "not separated". Days with it are valued at RM4.73 per avoidable kg, because the study's RM195.78 covers only 41.4 kg of avoidable waste (edible food left uneaten); other days keep the RM1.93 average over all waste. The avoidable target compares with the school's own baseline only (10 avoidable days), with no reference fallback | Accepted (new) | `summarise()`, `avoidableReduction()`, `drizzle/0001_avoidable_waste.sql` |

## Still open

1. SWCorp's food-waste segregation categories for the SOP page.
2. Serving sizes: the SOP points to the KKM–KPM healthy-canteen guide; no figures are hard-coded.
3. Bahasa Melayu UI: strings are not yet behind a `t()` helper.
4. Public and festival holidays (federal and state) are not yet excluded from "expected days"; KPM term breaks are (ADR-020).
5. Production email provider for Neon Auth (the shared sender is for development only).
