import "./env";
import fs from "node:fs";
import path from "node:path";

// Not importing src/db here: opening the database would recreate the file we are about to delete.
const url = process.env.DATABASE_URL || `file:${path.resolve(process.cwd(), process.env.DATABASE_PATH ?? "./data/shop.db")}`;
if (!url.startsWith("file:")) {
  console.error("db:reset only works on the local database file. To wipe a Turso database, delete and re-create it in the Turso dashboard.");
  process.exit(1);
}
const file = url.slice(5);
for (const f of [file, file + "-wal", file + "-shm"]) {
  if (fs.existsSync(f)) fs.rmSync(f);
}
console.log("Deleted " + file + ". Run `npm run db:setup` to create a fresh database.");
