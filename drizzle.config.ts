import { defineConfig } from "drizzle-kit";

// Local runs read .env.local (git-ignored). CI and Vercel set env vars directly.
try {
  process.loadEnvFile(".env.local");
} catch {
  // no .env.local: rely on the environment
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    // Migrations use the direct (unpooled) connection.
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
  strict: true,
  verbose: true,
});
