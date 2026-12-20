import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db, schema } from "@/db";

const COOKIE = "session";
const MAX_AGE = 60 * 60 * 24 * 7;

let cachedSecret: Uint8Array | null = null;

/**
 * The key that signs login cookies. Order of preference:
 *   1. AUTH_SECRET from the environment (best for hosting platforms).
 *   2. A random key created on first run and saved in data/.auth-secret (fine for one server with a disk).
 */
function secret(): Uint8Array {
  if (cachedSecret) return cachedSecret;
  const env = process.env.AUTH_SECRET;
  if (env && env.length >= 16) return (cachedSecret = new TextEncoder().encode(env));

  const file = path.resolve(process.cwd(), process.env.DATABASE_PATH ? path.dirname(process.env.DATABASE_PATH) : "./data", ".auth-secret");
  try {
    if (fs.existsSync(file)) {
      const saved = fs.readFileSync(file, "utf8").trim();
      if (saved.length >= 32) return (cachedSecret = new TextEncoder().encode(saved));
    }
    const fresh = crypto.randomBytes(32).toString("hex");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, fresh, { mode: 0o600 });
    return (cachedSecret = new TextEncoder().encode(fresh));
  } catch {
    throw new Error("Could not create a login secret. Set AUTH_SECRET in your environment (see .env.example).");
  }
}

export type SessionUser = { id: number; email: string; name: string; role: string };

export async function startSession(userId: number) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** The logged-in user, or null. Cached for one request. */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const id = Number(payload.sub);
    if (!Number.isInteger(id)) return null;
    return (
      (await db
        .select({ id: schema.users.id, email: schema.users.email, name: schema.users.name, role: schema.users.role })
        .from(schema.users)
        .where(eq(schema.users.id, id))
        .get()) ?? null
    );
  } catch {
    return null;
  }
});

/** Use at the top of admin pages and admin actions. Sends everyone else away. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") redirect("/?notadmin=1");
  return user;
}

/** Only allow same-site relative redirects. */
export function safeNext(next: unknown, fallback = "/account"): string {
  if (typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")) return next;
  return fallback;
}
