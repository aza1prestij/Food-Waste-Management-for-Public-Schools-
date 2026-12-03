# PLAYBOOK.md — How we build the Canteen Food Waste Platform ("Build With Me" method)

> **Source:** *Build With Me* (uploaded 3 Dec 2026). This file maps the book's practices onto our project.
> **Companion files (all in `docs/`):** `ARCHITECTURE.md` (v0.3, MVP scope), `TICKETS.md` (build order), `BRIEF.md` (one page), `DECISIONS.md` (ADRs), `BRIEF-v3.md` (full spec, formula reference), `BRIEF-v2.md` (superseded). House rules: `AGENTS.md` at the repo root.
> **Status:** Adopted as our working method · 3 Dec 2026 · updated 3 Dec 2026 (smoke test aligned with invite-only accounts)

---

## 1. The path we follow

| Book step | What it produces | Our status |
|---|---|---|
| **0.0 Before class** | Password manager, 2FA, agent installed, starter repo chosen, setup check | ◐ Vercel team `nur-azalila` exists (mockups project live). Still to confirm: password manager, 2FA ×3, Neon project in Singapore, usage alerts (MVP-01) |
| **1 Build the Brief** | One-page `BRIEF.md` + `AGENTS.md`/`CLAUDE.md` house rules | ◐ Drafted in MVP-02: one-page `docs/BRIEF.md`, `AGENTS.md`, `CLAUDE.md`; v3 spec kept as `docs/BRIEF-v3.md`. Sceptical-reviewer prompt still to run |
| **2 System design** | Stack, client/server split, Git repo, Vercel region | ✅ ARCHITECTURE v0.3; ADR-001/002 accepted (`docs/DECISIONS.md`) |
| **3 Database design** | Schema as code (Drizzle), constraints, roles grid, backups | ◐ In ARCHITECTURE §7–8 (DATA-MODEL.md split-out is v1.1) |
| **4a Build** | Architecture page, definition of done, tickets, ticket loop | ◐ ARCHITECTURE v0.3 + TICKETS.md (16 MVP tickets) aligned; build starts at MVP-03 |
| **4b Ship** | Commits, migrations on a Neon branch, preview → prod, smoke test, logs | ☐ |
| **5 Go live** | Pilot one-pager with one real school, pain-point grid | ☐ |

---

## 2. The five gates (never skipped, however good the AI gets)

| Gate | Rule | How it applies to us |
|---|---|---|
| **Money** | Every pay-per-use key has a hard spending limit | We make **no paid AI calls** at runtime. Only Vercel and Neon usage; set usage alerts on both |
| **Secrets** | Keys live in server-side env vars only. Never in chat, code, Git or the browser | `DATABASE_URL`, auth secrets → Vercel env vars + `.env.local` (git-ignored). `.env.example` has names only |
| **Production** | The agent gets **development credentials only**. You deploy and migrate production yourself | Agent works against a dev Neon database seeded with demo schools. It never sees the prod or prod-branch connection string |
| **Deletes** | Before anything destructive, end the prompt with **"Let's discuss approach."** Try it on a copy first; a backup must exist | Applies to migrations, bulk re-imports of audit data, resets, "clean up" requests |
| **Review** | A **different model** reviews every change before merge. The builder never reviews itself | Build with one model, review the raw diff + ticket with another vendor's model |

---

## 3. Step 1 — what the book wants from our brief

**The book's rule:** the brief is **one page**, readable by a non-technical person, and answers *Purpose / Scope / Functionality*. Our BRIEF v3 is a full specification (formulas, constants, data model). That detail is valuable but belongs elsewhere.

**Action: split BRIEF v3 into**
- `BRIEF.md` — one page, book template (below)
- `docs/METHODOLOGY.md` — formula spec, constants, golden fixtures (BRIEF v3 §6, §10)
- `docs/DECISIONS.md` — the §6.1 decisions (190 vs 365 days, GWP, 0.53 m³ claim, RM formula, pathway rule)
- `docs/DATA-MODEL.md` — tables, validation, export fields (BRIEF v3 §7)

**Gaps in BRIEF v3 the book would flag**
1. **Purpose names no real person.** The book wants a named user, not "users": e.g. *"Cikgu ___, sustainability coordinator at SK ___ in Hulu Selangor, who weighs canteen waste on paper and can't tell the PPD whether it's going down."* Plus one checkable success sign: *"She sees this term's g/student vs baseline on one screen without a spreadsheet."*
2. **"Out" items need a reason and a revisit trigger.** e.g. *"Out: smart-scale IoT, because manual entry takes < 60 s; revisit when > 50 schools."*
3. **No user stories.** Workflows exist; rewrite as 5–10 lines of *As a [role], I can [action], so that [benefit].*
4. **No "Done means" line** you can check in a browser.
5. **No "never break" rules**, which become database constraints (see §5).

**Book template**
```
# BRIEF: <app name> (one page, no more)
## Purpose
For: <one real person, by name or description>
Problem today: <what hurts, in their words>
Success looks like: <one sign you could check>
## Scope
In (version 1):
- <feature>
Out (not in version 1), with the reason:
- <tempting feature> because <reason>; revisit when <trigger>
## Functionality (5 to 10 user stories)
- As a <role>, I can <action>, so that <benefit>.
## Data, money and people
We store: <things>
Money: <none / customers pay us / we pay out>
Personal data: <what, and who may see it>
Never break: <rules that must always hold>
## Done means
<a journey you can click through on a phone>
```

**Then run the book's review prompt:** *"Here is my BRIEF.md. Don't write any code. Act as a sceptical product reviewer. List anything vague, anything missing from Out of scope that you would otherwise be tempted to build, and any user story without a clear benefit. Ask me up to five questions."*

---

## 4. Step 2 — stack decision

| Layer | Book's stack | Our BRIEF v3 | Note |
|---|---|---|---|
| Framework | **TanStack Start** | Next.js | Book lists Next.js as "also fine"; TanStack keeps us aligned with every chapter and the starter repos. ARCHITECTURE v0.3 proposes TanStack (ADR-001) |
| Database | **PostgreSQL on Neon** | Neon *or* Supabase | Book deliberately avoids all-in-one platforms: browser never touches the DB |
| Auth | **Neon Auth** | Auth.js / Supabase Auth | Follows from the DB choice (ADR-002) |
| ORM | **Drizzle** | Drizzle | ✅ match |
| Validation | **Zod** | Zod | ✅ match |
| Hosting | **Vercel** | Vercel | ✅ match. Put server + DB in the **same region** (Singapore) |
| Errors | Sentry (optional) | — | Vercel logs alone at first |
| Payments | Stripe / bank slip | — | **N/A**, skip 4.8 |

**Starter repo:** none of the three (CRM, Shop, Q&A) is a food-waste app. The **Simple Shop** is the closest fit: no paid AI calls, exactness rules, "never record twice" logic, staff/owner roles. All three ship with sign-in + database on the book's stack.

---

## 5. Step 3 — database practices applied to our data

- **Exact numbers, never floats.** The book stores money as whole cents. We do the same: **weights as integer grams**, **money as integer sen**. The UI still accepts kg, and the server converts.
- **Snapshots.** Like *price at the time*, each audit row stores the **enrolment and portions used that day**, and each export stores `constants_version`. Updating a school's enrolment must never rewrite old results.
- **Constraints ("never break")**
  - One audit per school per day: unique (`school_id`, `audit_date`)
  - No negative weights; post-consumer categories sum ≤ post-consumer total
  - Every audit belongs to a school; every school to a cohort
  - Enrolment > 0
- **Roles grid with ownership checks (3.6).** Every query on private data names its check on the server.

| Table | Field officer | Coordinator | Programme lead |
|---|---|---|---|
| `schools` | read own assigned | read/edit own | read all in cohort |
| `waste_audits` | create/edit own school, own entries | read/create/edit own school | read all in cohort |
| `diversion_logs` | create own school | read/create/edit own school | read all in cohort |
| exports | — | own school | whole cohort |
| `users` | own profile | — | invite/assign in cohort |

- **Schema as code.** `schema.ts` → `npm run db:generate` → reviewed SQL migration file. **Never `drizzle-kit push`.**
- **Backups.** Neon branch = save point, not backup. Take a `pg_dump` export to a place only we can reach, and **practise one restore before the pilot**. During the pilot, a weekly `pg_dump` is a named routine, run by hand (ARCHITECTURE §7.5).
- **Personal data (PDPA 2010).** No student-level data, only aggregate counts and staff emails.

---

## 6. Step 4a — build loop

**House rules file** (`AGENTS.md`, with `CLAUDE.md` saying "Read AGENTS.md"), short and checkable:
```
# House rules: canteen food waste platform
- Discuss the approach and wait for my OK before writing code.
- Read BRIEF.md first. Anything listed as Out stays out.
- Read the ticket and the ARCHITECTURE.md sections it cites before writing code.
- Weights are integer grams, money is integer sen. Never floating point in storage.
- Every formula and constant lives in src/domain, has a test and a citation comment.
- All database access is on the server, with an ownership check by role and school.
- Never put a secret in code or in a client-side variable.
- Never run migrations or deletes on production. Propose; I approve.
- If the ticket and ARCHITECTURE.md disagree, stop and say so.
- Explain each change in plain English before committing.
```

**Prompting: the five-step conversation**
1. *Context:* "Read BRIEF.md and AGENTS.md."
2. *Discuss:* "I want ___. **Let's discuss approach.**"
3. *Questions:* "Now ask me what you need to pick one."
4. *Agree:* "Go with option B. Write the plan as a numbered list. Wait for my OK."
5. *Build:* "OK. Build step 1 only. Then stop and show me."

**Tickets** (the book says under an hour each; our MVP tickets merge small steps and may take 1–2 hours, ADR-016): outcome · acceptance criteria · out of scope · data touched · risk · **architecture refs**. Order them so the app works after every one. Have a second model review each ticket *before* building. Full list: `TICKETS.md`.

**Ticket loop:** brief → ticket → ticket review → build on a branch → code review by a **different model** (raw diff + ticket + cited architecture sections) → fix → review again → merge.

**Definition of done (every ticket)**
- [ ] Does what the ticket says; seen working in the browser on a phone
- [ ] Tests cover the main path **and at least one failure path**
- [ ] Inputs validated on the server (Zod); private data has an ownership check
- [ ] Errors show a helpful message; detail logged privately; correct status code
- [ ] No secrets in code or browser
- [ ] Different-model review done; every finding fixed or answered
- [ ] Committed: one idea per commit, clear message
- [ ] *(ours)* Any new formula/constant has a golden-fixture test + citation
- [ ] *(ours)* If the change alters architecture, ARCHITECTURE.md updated in the same PR

---

## 7. Step 4b — ship

- **Commits:** one idea each, every commit works.
- **Migrations:** branch prod in Neon → rehearse → check main journey → export backup → apply at a quiet hour → keep branch 1–2 days. Prefer additive changes. **You** paste the prod commands, not the agent.
- **Deploys:** branch → private preview (on a Neon branch DB) → smoke test → review → merge → production.
- **Smoke test (every preview, ~10 min)**
  1. URL loads over https on phone + laptop
  2. Sign-in works for an **invited** account (accounts are invite-only, ADR-010): on preview use a seeded test user (ARCHITECTURE §8.3); on production add a fresh test email with the RUNBOOK user script (`/admin/users` is v1.1), accept the magic link, sign out, sign in again. Confirm there is **no** self sign-up form.
  3. Private is private: coordinator A cannot open school B's audits by changing the URL (expect 404)
  4. The one critical path: log an audit → result card shows correct g/student, RM, CH₄
  5. Made-up URL → friendly 404; deliberate error → polite message, no code on screen
  6. That deliberate error appears in Vercel logs
- **UAT:** watch one real coordinator or canteen operator log a real day's weights at the scale. Note where they stall.
- **Silent failures:** check that every audit save is actually in the DB; no empty `catch` blocks. During the pilot, run the weekly coverage query from RUNBOOK (ARCHITECTURE §13).

---

## 8. Step 5 — go live as a pilot

**Pain-point grid first** (after 3–4 conversations with coordinators/operators): pain · who feels it · how often · cost now · workaround · does our app fix it? Pick the row that is frequent *and* already costly.

**Pilot one-pager**

| Term | Draft for us |
|---|---|
| Scope | Daily audit logging + school dashboard only |
| Duration | One school term (or 4–6 weeks) |
| Users | 1–3 schools: coordinator + canteen operator each |
| Fallback | Paper weighing sheet; entered afterwards |
| Success | Decided now, e.g. ≥ 80% of operating days logged; coordinator still using it in the final week; PPD accepts the export |

MVP = the smallest thing that tests one assumption. Ours: *"Schools will log daily weights if it takes under a minute, and the result helps them act."*

---

## 9. Habits worth keeping
- **Context rot:** start fresh agent sessions often; resume from BRIEF.md + a short summary.
- **When the AI is confidently wrong:** ask "how sure are you, and how would we check?"; ask it to quote the file and line; if it circles twice, start a new session.
- **Invite pushback** in every prompt: "If this is a bad idea, say so."
- **Never start an agent session in Downloads/Desktop/Documents**, and read any skill or MCP server before installing it.
