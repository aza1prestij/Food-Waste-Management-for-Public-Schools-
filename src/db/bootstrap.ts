// Creates a real (non-demo) cohort and its first programme lead. Safe to run on production:
// it only inserts, refuses if the cohort or the lead already exists, and asks for confirmation.
//
// Usage: COHORT_NAME="Hulu Selangor pilot" COHORT_DISTRICT="Hulu Selangor" COHORT_START=2027-01-04 \
//        LEAD_EMAIL=lead@example.my CONFIRM=yes npm run db:bootstrap
import { Pool } from "@neondatabase/serverless";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

try {
  process.loadEnvFile(".env.local");
} catch {
  // rely on the environment
}

const need = (k: string) => {
  const v = process.env[k]?.trim();
  if (!v) throw new Error(`${k} is required.`);
  return v;
};
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set.");
const name = need("COHORT_NAME");
const district = need("COHORT_DISTRICT");
const startDate = need("COHORT_START");
const email = need("LEAD_EMAIL").toLowerCase();
if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || Number.isNaN(Date.parse(`${startDate}T00:00:00Z`))) {
  throw new Error("COHORT_START must be a real date, YYYY-MM-DD.");
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("LEAD_EMAIL doesn't look like an email address.");

const host = new URL(url).host;
console.log(`Database: ${host}`);
if (process.env.CONFIRM !== "yes") {
  console.log("Dry run. Re-run with CONFIRM=yes to write.");
  process.exit(0);
}

const pool = new Pool({ connectionString: url });
const db = drizzle({ client: pool, schema });
const [existing] = await db.select().from(schema.cohorts).where(eq(schema.cohorts.name, name)).limit(1);
const [member] = await db.select().from(schema.memberships).where(eq(schema.memberships.email, email)).limit(1);
if (existing) {
  console.log(`Cohort "${name}" already exists; nothing changed.`);
} else if (member) {
  console.log(`${email} already has access to a cohort; nothing changed.`);
} else {
  await db.transaction(async (tx) => {
    const [cohort] = await tx.insert(schema.cohorts).values({ name, district, startDate }).returning();
    await tx.insert(schema.memberships).values({ email, role: "lead", cohortId: cohort!.id, invitedBy: "bootstrap" });
  });
  console.log(`Created cohort "${name}" with programme lead ${email}.`);
}
await pool.end();
