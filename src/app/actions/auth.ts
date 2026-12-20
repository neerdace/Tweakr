"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { endSession, safeNext, startSession } from "@/lib/auth";

export type FormState = { error?: string; values?: Record<string, string | string[]> } | undefined;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Compared against when the email is unknown, so response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

function str(v: FormDataEntryValue | null, max = 200) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export async function register(_prev: FormState, fd: FormData): Promise<FormState> {
  const name = str(fd.get("name"), 80);
  const email = str(fd.get("email"), 200).toLowerCase();
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string) : "";
  const values = { name, email };
  if (name.length < 2) return { error: "Enter your name (at least 2 characters).", values };
  if (!EMAIL.test(email)) return { error: "Enter a valid email address.", values };
  if (password.length < 8 || password.length > 100) return { error: "Use a password of 8 to 100 characters.", values };

  const taken = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email)).get();
  if (taken) return { error: "An account with that email already exists. Log in instead.", values };

  const created = await db
    .insert(schema.users)
    .values({ name, email, passwordHash: await bcrypt.hash(password, 10) })
    .returning({ id: schema.users.id })
    .get();
  await startSession(created.id);
  redirect(safeNext(fd.get("next")));
}

export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd.get("email"), 200).toLowerCase();
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string) : "";
  const values = { email };
  const user = await db.select().from(schema.users).where(eq(schema.users.email, email)).get();
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) return { error: "Email or password is incorrect.", values };
  await startSession(user.id);
  redirect(safeNext(fd.get("next")));
}

export async function logout() {
  await endSession();
  redirect("/");
}
