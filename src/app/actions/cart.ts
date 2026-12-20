"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { getCart, setCart } from "@/lib/cart";
import { isBuyable } from "@/lib/data";

/** Adds an asset to the cart. Each asset can be in the cart once: one purchase gives you the files. */
export async function addToCart(productId: number) {
  const p = await db.select({ active: schema.products.active, fileName: schema.products.fileName }).from(schema.products).where(eq(schema.products.id, productId)).get();
  if (!p || !isBuyable(p)) return;
  const lines = await getCart();
  if (!lines.some((l) => l.id === productId)) lines.push({ id: productId, qty: 1 });
  await setCart(lines);
  revalidatePath("/", "layout");
}

export async function removeFromCart(productId: number) {
  await setCart((await getCart()).filter((l) => l.id !== productId));
  revalidatePath("/", "layout");
}
