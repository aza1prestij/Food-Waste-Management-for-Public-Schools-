# BRIEF: Sisa Kantin (one page, no more)

> MVP brief · 3 Dec 2026 · scope = ADR-016 · full spec and formulas: `docs/BRIEF-v3.md` · how it is built: `docs/ARCHITECTURE.md`

## Purpose
**For:** Cikgu Aina, sustainability coordinator at SK Contoh Satu in Hulu Selangor *(working persona: replace with the real coordinator and school once confirmed)*. Her canteen operator weighs kitchen and plate waste on a paper sheet; she copies it into a spreadsheet when she has time.
**Problem today:** "I have weeks of weights on paper, but I can't tell the PPD whether our waste is going down, or what it is costing us."
**Success looks like:** by week 4 of the pilot term she opens one screen and sees this term's **g/student/day against her school's own baseline**, without a spreadsheet, and sends the PPD a CSV they accept.

## Scope
**In (version 1):**
- Invite-only sign-in for operators, coordinators and the programme lead.
- Log a day's kitchen and plate waste in kg (today or an earlier day), with a result card.
- School dashboard: g/student, g/portion, % input lost, RM lost, against the school's baseline; modelled CH₄ shown separately.
- CSV export for one school or the whole pilot.

**Out (not in version 1), with the reason:**
- Compost / diversion log, because Phase 1 measurement comes first; revisit when a pilot school runs a composter.
- Cohort dashboard and charts, because 1–3 schools fit in a CSV; revisit when the pilot passes 3 schools.
- Invite page, because a maintainer can add 10 people by script; revisit when the lead needs to add people weekly.
- In-app SOP, because a printed sheet sits at the scale anyway; revisit if operators ask for it on the phone.
- Offline mode, because the paper sheet is the fallback; revisit if UAT shows no signal at canteens.
- Smart scales / IoT, because manual entry takes under 60 s; revisit beyond 50 schools.
- Student accounts, learning modules, KPM single sign-on, policy tools, because they are Phases 2 and 4.
- Bahasa Melayu screens, because pilot coordinators work in English; strings are ready for translation; revisit if operators struggle in UAT.
- A separate history screen, because the dashboard's daily table and the date picker on `/log` cover it; revisit if users can't find past days.

## Functionality
- As a **canteen operator**, I can log today's kitchen and plate waste in under a minute, so that weighing becomes a daily habit.
- As a **canteen operator**, I can enter a day I recorded on paper, so that missed days are not lost.
- As a **canteen operator**, I am warned when a weight looks like grams typed as kg, so that one typo doesn't spoil the term's numbers.
- As a **coordinator**, I see each day's g/student, RM lost and % of food wasted right after saving, so that I can act the same week.
- As a **coordinator**, I see this term against my school's baseline, so that I know whether we are reaching the 20% plate-waste target.
- As a **coordinator**, I download my school's data as CSV, so that I can report to the PPD.
- As a **programme lead**, I see and export every pilot school's data, so that the district has a comparable SDG 12.3.1(b) baseline.
- As a **coordinator**, I can only see my own school, so that schools trust the pilot with their data.

## Data, money and people
**We store:** schools (name, state, enrolment, portions, baseline period); one waste record per school per day, in grams; who changed what.
**Money:** none. No payments, no paid AI calls.
**Personal data:** staff names and emails only; **no student data**. Users see only their own school; the lead sees the pilot cohort (PDPA 2010).
**Never break:** one record per school per day · no negative weights or > 500 kg per stream · plate categories never exceed the plate total · enrolment > 0 · every record belongs to a school · past results never change when enrolment changes.

## Assumptions to check with the coordinator (this week)
Weighing happens once a day, after the last meal break · the canteen operator logs it on their own smartphone · phone signal at the canteen is usable most days (paper sheet otherwise) · English screens are acceptable · the term has at least 10 operating days before any break.

## Done means
On a phone, a canteen operator signs in from the email link → taps **Log today** → enters 4.8 kg kitchen and 5.3 kg plate waste → saves → sees **g/student, g/portion, RM lost and theoretical CH₄** → the coordinator opens the school dashboard and sees the day counted against the baseline → downloads a CSV that opens correctly in Excel.
