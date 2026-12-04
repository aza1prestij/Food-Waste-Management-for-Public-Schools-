// Apply committed SQL migrations from drizzle/. Run against the dev branch only;
// production migrations are run by a person (docs/RUNBOOK.md).
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { migrate } from "drizzle-orm/neon-serverless/migrator";

try {
  process.loadEnvFile(".env.local");
} catch {
  // rely on the environment
}

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set.");
if (process.env.VERCEL_ENV === "production" && process.env.ALLOW_PROD_MIGRATE !== "1") {
  throw new Error("Refusing to migrate production without ALLOW_PROD_MIGRATE=1 (see docs/RUNBOOK.md).");
}

const pool = new Pool({ connectionString: url });
await migrate(drizzle({ client: pool }), { migrationsFolder: "drizzle" });
await pool.end();
console.log("Migrations applied.");
