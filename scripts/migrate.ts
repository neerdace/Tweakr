import "./env";
import fs from "node:fs";
import path from "node:path";
import { migrate } from "drizzle-orm/libsql/migrator";
import { db, databaseUrl } from "../src/db";

async function main() {
  const url = databaseUrl();
  if (url.startsWith("file:")) fs.mkdirSync(path.dirname(url.slice(5)), { recursive: true });
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log(`Database migrated (${url.startsWith("file:") ? "local file" : url.split("?")[0]}).`);
}
main().catch((e) => { console.error(e); process.exit(1); });
