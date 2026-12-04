import "server-only";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

// Pooled connection, server only. The WebSocket driver supports transactions.
// Created on first use, so `next build` works without database credentials.
function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
  return drizzle({ client: new Pool({ connectionString: url }), schema });
}

type Database = ReturnType<typeof connect>;
const globalForDb = globalThis as unknown as { db?: Database };

export const db = new Proxy({} as Database, {
  get(_target, prop) {
    globalForDb.db ??= connect();
    const value = Reflect.get(globalForDb.db, prop, globalForDb.db);
    return typeof value === "function" ? value.bind(globalForDb.db) : value;
  },
});

export type Db = Database;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export { schema };
