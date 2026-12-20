import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import path from "node:path";
import * as schema from "./schema";

/**
 * One database layer for both worlds:
 * - On your computer it is a plain file (data/shop.db), nothing to install.
 * - On Vercel you set DATABASE_URL (and DATABASE_AUTH_TOKEN) to a free Turso database.
 */
export function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  return `file:${path.resolve(process.cwd(), process.env.DATABASE_PATH ?? "./data/shop.db")}`;
}

// Reuse one connection across hot reloads in development.
const g = globalThis as unknown as { __shopDb?: ReturnType<typeof createClient> };
const client = g.__shopDb ?? createClient({ url: databaseUrl(), authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
if (process.env.NODE_ENV !== "production") g.__shopDb = client;
if (databaseUrl().startsWith("file:")) {
  void client.execute("PRAGMA foreign_keys = ON");
  void client.execute("PRAGMA journal_mode = WAL");
}

export const db = drizzle(client, { schema });
export { schema };
