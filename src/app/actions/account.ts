"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getUser } from "@/lib/auth";
import type { FormState } from "./auth";

export async function changePassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Please log in again." };
  const cur = typeof fd.get("current") === "string" ? (fd.get("current") as string) : "";
  const next = typeof fd.get("next") === "string" ? (fd.get("next") as string) : "";
  const row = await db.select().from(schema.users).where(eq(schema.users.id, user.id)).get();
  if (!row || !(await bcrypt.compare(cur, row.passwordHash))) return { error: "Your current password is not correct." };
  if (next.length < 8 || next.length > 100) return { error: "The new password must be 8 to 100 characters." };
  await db.update(schema.users).set({ passwordHash: await bcrypt.hash(next, 10) }).where(eq(schema.users.id, user.id)).run();
  return { values: { done: "yes" } };
}
