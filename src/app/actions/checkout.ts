"use server";

import crypto from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { getUser } from "@/lib/auth";
import { getCart, setCart } from "@/lib/cart";
import { isBuyable } from "@/lib/data";
import type { FormState } from "./auth";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
class CheckoutError extends Error {}

const s = (fd: FormData, k: string, max = 200) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
};

/**
 * Creates an order from the cart. Prices are read from the database inside one transaction,
 * so a customer can never pay a price they edited in the browser.
 * No money is taken yet: the order is marked completed and downloads unlock at once.
 * To charge cards, see docs/05-deploy-and-payments.md (create the order only after the payment succeeds).
 */
export async function placeOrder(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = { name: s(fd, "name", 100), email: s(fd, "email").toLowerCase() };
  if (values.name.length < 2) return { error: "Enter your name.", values };
  if (!EMAIL.test(values.email)) return { error: "Enter a valid email address.", values };

  const cart = await getCart();
  if (!cart.length) return { error: "Your cart is empty.", values };
  const user = await getUser();

  let token: string;
  try {
    token = await db.transaction(async (tx) => {
      const rows = await tx.select().from(schema.products).where(inArray(schema.products.id, cart.map((l) => l.id))).all();
      const lines = cart.map((l) => {
        const p = rows.find((r) => r.id === l.id);
        if (!p || !isBuyable(p)) throw new CheckoutError("An item in your cart is no longer available. Review your cart and try again.");
        return p;
      });
      const total = lines.reduce((t, p) => t + p.priceCents, 0);
      const tok = crypto.randomBytes(16).toString("hex");
      const order = await tx
        .insert(schema.orders)
        .values({ number: `tmp-${tok}`, token: tok, userId: user?.id ?? null, ...values, status: "completed", paymentMethod: "DEMO", subtotalCents: total, totalCents: total })
        .returning({ id: schema.orders.id })
        .get();
      await tx.update(schema.orders).set({ number: `ORD-${10000 + order.id}` }).where(eq(schema.orders.id, order.id)).run();
      for (const p of lines) {
        await tx.insert(schema.orderItems).values({ orderId: order.id, productId: p.id, name: p.name, sku: p.sku, unitPriceCents: p.priceCents }).run();
      }
      return tok;
    });
  } catch (e) {
    if (e instanceof CheckoutError) return { error: e.message, values };
    throw e;
  }

  await setCart([]);
  revalidatePath("/", "layout");
  redirect(`/order/${token}`);
}
