// Seeds the dev database with the 10-school Hulu Selangor demo cohort (ARCHITECTURE.md §7.4).
// Day-one totals match the baseline study: 101.3 kg/day across 10 canteens, 48.4 kg pre-consumer,
// 12.2 g/student/day and 6.4 g/portion/day. All names, people and numbers are demo data.
//
// Usage: npm run db:seed   (refuses to run if the database already has a cohort)
//        SEED_LEAD_EMAIL=you@example.my npm run db:seed   (also invites you as programme lead)
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { operatingDays } from "../../domain/calendar";
import * as schema from "../schema";

try {
  process.loadEnvFile(".env.local");
} catch {
  // rely on the environment
}
if (process.env.VERCEL_ENV === "production") throw new Error("Refusing to seed production.");
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set.");

// Deterministic pseudo-random numbers so every seed run gives the same data.
let state = 20261203;
const rand = () => {
  state = (state * 1664525 + 1013904223) % 2 ** 32;
  return state / 2 ** 32;
};
const jitter = (spread: number) => 1 + (rand() * 2 - 1) * spread;

type Setup = (typeof schema.recoveryEnum.enumValues)[number];
// name, level, enrolment, portions, recovery, logging rate, reduction achieved by the last week
const SCHOOLS: [string, "primary" | "secondary", number, number, Setup, number, number][] = [
  ["SK Contoh Satu", "primary", 830, 1583, "leased_composter", 0.9, 0.11],
  ["SK Contoh Dua", "primary", 640, 1220, "drum", 1, 0.22],
  ["SMK Contoh Tiga", "secondary", 1120, 2140, "none", 0.95, 0.1],
  ["SK Contoh Empat", "primary", 612, 1150, "none", 0.55, 0],
  ["SMK Contoh Lima", "secondary", 1210, 2300, "bsfl", 1, 0.2],
  ["SK Contoh Enam", "primary", 705, 1350, "drum", 0.85, 0.06],
  ["SK Contoh Tujuh", "primary", 560, 1070, "none", 0.75, 0.02],
  ["SMK Contoh Lapan", "secondary", 1046, 2000, "leased_composter", 0.9, 0.11],
  ["SK Contoh Sembilan", "primary", 890, 1700, "drum", 0.95, 0.15],
  ["SK Contoh Sepuluh", "primary", 690, 1325, "none", 0.7, 0.03],
];
// Σ enrolment = 8,303 → 101.3 kg ÷ 8,303 = 12.2 g/student/day. Σ portions = 15,838 → 6.4 g/portion.

const COHORT_START = "2026-11-02";
const LAST_DAY = "2026-12-03";
const PRE_SHARE = 48.4 / 101.3;

async function main() {
  const pool = new Pool({ connectionString: url });
  const db = drizzle({ client: pool, schema });

  const existing = await db.select({ id: schema.cohorts.id }).from(schema.cohorts).limit(1);
  if (existing.length) {
    console.log("Database already has a cohort; not seeding again.");
    await pool.end();
    return;
  }

  const days = operatingDays(COHORT_START, LAST_DAY, "Selangor");
  const actor = "seed";

  await db.transaction(async (tx) => {
    const [cohort] = await tx
      .insert(schema.cohorts)
      .values({ name: "Hulu Selangor pilot", district: "Hulu Selangor", startDate: COHORT_START })
      .returning();
    if (!cohort) throw new Error("cohort insert failed");

    const leadEmails = ["rahimah.ppd@example.my"];
    const extra = process.env.SEED_LEAD_EMAIL?.trim().toLowerCase();
    if (extra) leadEmails.push(extra);
    await tx.insert(schema.memberships).values(
      leadEmails.map((email) => ({ email, role: "lead" as const, cohortId: cohort.id, status: "invited" as const })),
    );

    for (const [i, [name, level, enrolment, portions, recovery, rate, reduction]] of SCHOOLS.entries()) {
      const [school] = await tx
        .insert(schema.schools)
        .values({
          cohortId: cohort.id,
          name,
          district: "Hulu Selangor",
          state: "Selangor",
          act672: false,
          level,
          enrolment,
          avgDailyPortions: portions,
          recoverySetup: recovery,
        })
        .returning();
      if (!school) throw new Error("school insert failed");

      const n = i + 1;
      await tx.insert(schema.memberships).values([
        { email: `cikgu.${n}@example.my`, role: "coordinator", cohortId: cohort.id, schoolId: school.id },
        { email: `kantin.${n}@example.my`, role: "field", cohortId: cohort.id, schoolId: school.id },
      ]);

      const rows = days
        .map((auditDate, d) => {
          // Day one is always logged so the cohort's first day matches the baseline study.
          if (d > 0 && rand() > rate) return null;
          const progress = d / (days.length - 1);
          const gPerStudent = 12.2 * (1 - reduction * progress) * (d === 0 ? 1 : jitter(0.06));
          const totalG = Math.round(enrolment * gPerStudent);
          const preShare = d === 0 ? PRE_SHARE : PRE_SHARE * jitter(0.08);
          const preG = Math.round(totalG * preShare);
          const postG = totalG - preG;
          const hasSplit = rand() < 0.6;
          const staple = Math.round(postG * 0.48);
          const veg = Math.round(postG * 0.3);
          const protein = Math.round(postG * 0.14);
          const diverts = recovery !== "none" && rand() < 0.8;
          return {
            schoolId: school.id,
            auditDate,
            preG,
            postG,
            postStapleG: hasSplit ? staple : null,
            postVegG: hasSplit ? veg : null,
            postProteinG: hasSplit ? protein : null,
            postOtherG: hasSplit ? postG - staple - veg - protein : null,
            // First ten days, then Fridays: 41% avoidable, the Hulu Selangor share (41.4 of 101.3 kg).
            avoidableG: d < 10 || new Date(`${auditDate}T00:00:00Z`).getUTCDay() === 5 ? Math.round(totalG * 0.41) : null,
            inputG: rand() < 0.4 ? Math.round(totalG / (0.174 * jitter(0.1))) : null,
            pathway: diverts ? (recovery === "bsfl" ? ("bsfl" as const) : ("aerobic_compost" as const)) : ("landfill" as const),
            enrolmentSnapshot: enrolment,
            portionsSnapshot: portions,
            createdBy: actor,
            updatedBy: actor,
          };
        })
        .filter((r) => r !== null);
      await tx.insert(schema.wasteAudits).values(rows);

      if (recovery !== "none") {
        const divertedG = rows.filter((r) => r.pathway !== "landfill").reduce((a, r) => a + r.preG + r.postG, 0);
        const outputG = Math.round(divertedG * 0.387);
        await tx.insert(schema.diversionLogs).values({
          schoolId: school.id,
          periodStart: COHORT_START,
          periodEnd: "2026-11-30",
          method: recovery === "bsfl" ? "bsfl" : "aerobic_compost",
          divertedG,
          outputG,
          soldG: Math.round(outputG * 0.9),
          priceSenPerKg: 1000,
          operatingCostSen: recovery === "leased_composter" ? 63333 : 5000,
          createdBy: actor,
        });
      }
    }
  });

  console.log(`Seeded 10 schools, ${days.length} operating days.`);
  await pool.end();
}

await main();
