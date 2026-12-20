import "./env";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, schema } from "../src/db";

// Usage: npm run admin:create -- you@example.com "a-strong-password" "Your Name"
const [email, password, name = "Admin"] = process.argv.slice(2);
if (!email || !password || password.length < 8) {
  console.error('Usage: npm run admin:create -- you@example.com "password-of-8+-characters" "Your Name"');
  process.exit(1);
}
async function main() {
const e = email.toLowerCase();
const hash = bcrypt.hashSync(password, 10);
const existing = await db.select().from(schema.users).where(eq(schema.users.email, e)).get();
if (existing) {
  await db.update(schema.users).set({ role: "admin", passwordHash: hash }).where(eq(schema.users.id, existing.id)).run();
  console.log(`Updated ${e}: now an admin with the new password.`);
} else {
  await db.insert(schema.users).values({ email: e, name, passwordHash: hash, role: "admin" }).run();
  console.log(`Created admin ${e}.`);
}
}
main().catch((err) => { console.error(err); process.exit(1); });
