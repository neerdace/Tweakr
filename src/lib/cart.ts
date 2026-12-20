import { cookies } from "next/headers";

const COOKIE = "cart";
export type CartLine = { id: number; qty: number };

export async function getCart(): Promise<CartLine[]> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: CartLine[] = [];
    for (const l of parsed.slice(0, 50)) {
      if (l && Number.isInteger(l.id) && l.id > 0 && Number.isInteger(l.qty) && l.qty > 0) {
        out.push({ id: l.id, qty: Math.min(l.qty, 99) });
      }
    }
    return out;
  } catch {
    return [];
  }
}

export async function setCart(lines: CartLine[]) {
  (await cookies()).set(COOKIE, JSON.stringify(lines.slice(0, 50)), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}
