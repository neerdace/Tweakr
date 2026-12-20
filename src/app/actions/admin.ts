"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { ORDER_STATUSES } from "@/lib/constants";
import { slugify } from "@/lib/slug";
import { orderProductCount } from "@/lib/data";
import { adoptDirectAsset, directMode, removeAsset, saveAsset, saveImage } from "@/lib/uploads";
import type { FormState } from "./auth";

const { products, categories, orders } = schema;
const txt = (fd: FormData, k: string, max: number) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
};
const refresh = () => revalidatePath("/", "layout");

/* ---------------- Products ---------------- */

/** Creates a product (no id in the form) or updates one (hidden id field). Used by the Add and Edit pages. */
export async function saveProduct(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(fd.get("id")) || 0;
  const existing = id ? await db.select().from(products).where(eq(products.id, id)).get() : undefined;
  if (id && !existing) return { error: "That product no longer exists." };

  const v = {
    name: txt(fd, "name", 120), description: txt(fd, "description", 3000), price: txt(fd, "price", 12), compareAt: txt(fd, "compareAt", 12),
    sku: txt(fd, "sku", 40).toUpperCase(), format: txt(fd, "format", 120), software: txt(fd, "software", 160), categoryId: txt(fd, "categoryId", 8), imageUrl: txt(fd, "imageUrl", 500),
    featured: fd.get("featured") ? "on" : "", active: fd.get("active") ? "on" : "",
  };
  const values = { ...v, id: String(id || "") };
  const fail = (error: string): FormState => ({ error, values });

  if (v.name.length < 2) return fail("Give the product a name.");
  if (v.description.length < 10) return fail("Write a short description (at least 10 characters).");
  const price = Number(v.price);
  if (!v.price || !Number.isFinite(price) || price < 0 || price > 1_000_000) return fail("Enter a price, for example 19.99. Use 0 for a free asset.");
  let compareAt: number | null = null;
  if (v.compareAt) {
    const c = Number(v.compareAt);
    if (!Number.isFinite(c) || c <= 0) return fail("The 'was' price must be a number above 0, or left empty.");
    compareAt = Math.round(c * 100);
  }
  if (!/^[A-Z0-9._-]{2,40}$/.test(v.sku)) return fail("The SKU must be 2 to 40 letters, numbers, dots, dashes or underscores (no spaces).");
  let categoryId: number | null = null;
  if (v.categoryId) {
    categoryId = Number(v.categoryId);
    if (!(await db.select({ id: categories.id }).from(categories).where(eq(categories.id, categoryId)).get())) return fail("Pick a category from the list.");
  }
  const skuTaken = await db.select({ id: products.id }).from(products).where(id ? and(eq(products.sku, v.sku), ne(products.id, id)) : eq(products.sku, v.sku)).get();
  if (skuTaken) return fail("Another product already uses that SKU. SKUs must be unique.");

  // The downloadable file: required for a new product, optional when editing (a new file replaces the old one for everyone).
  // On Vercel the browser uploads the file straight to Blob and sends us its name (assetName). Locally the file comes in the form.
  const assetFile = fd.get("assetFile");
  const assetName = txt(fd, "assetName", 60);
  const hasNewAsset = !!assetName || (assetFile instanceof File && assetFile.size > 0);
  if (!existing?.fileName && !hasNewAsset) return fail("Choose the asset file buyers will download.");
  let asset: { fileName: string; fileLabel: string; fileSize: number } | null = null;
  if (hasNewAsset) {
    const saved = assetName && directMode()
      ? await adoptDirectAsset(assetName, txt(fd, "assetLabel", 120), Number(fd.get("assetSize")) || 0)
      : await saveAsset(assetFile as File);
    if ("error" in saved) return fail(saved.error);
    asset = saved;
  }

  // Photo: a new upload wins, then a pasted link, then "remove", otherwise keep what the product had.
  let image: string | null = existing?.image ?? null;
  const file = fd.get("imageFile");
  if (file instanceof File && file.size > 0) {
    const saved = await saveImage(file);
    if ("error" in saved) {
      if (asset) await removeAsset(asset.fileName);
      return fail(saved.error);
    }
    image = saved.path;
  } else if (v.imageUrl) {
    try {
      const u = new URL(v.imageUrl);
      if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
    } catch {
      if (asset) await removeAsset(asset.fileName);
      return fail("The photo link must start with https://");
    }
    image = v.imageUrl;
  } else if (fd.get("removeImage")) {
    image = null;
  }

  const row = { name: v.name, description: v.description, priceCents: Math.round(price * 100), compareAtCents: compareAt, sku: v.sku, format: v.format, software: v.software, ...(asset ?? {}), categoryId, image, featured: !!v.featured, active: !!v.active };
  if (existing) {
    await db.update(products).set(row).where(eq(products.id, existing.id)).run();
    if (asset) await await removeAsset(existing.fileName);
  } else {
    const base = slugify(v.name);
    let slug = base;
    for (let n = 2; await db.select({ id: products.id }).from(products).where(eq(products.slug, slug)).get(); n++) slug = `${base}-${n}`;
    await db.insert(products).values({ ...row, slug }).run();
  }
  refresh();
  redirect(`/admin/products?saved=${encodeURIComponent(v.name)}`);
}

export async function deleteProduct(id: number) {
  await requireAdmin();
  const p = await db.select().from(products).where(eq(products.id, id)).get();
  if (!p) redirect("/admin/products");
  // Deleting a sold asset would break the downloads people already paid for, so only unsold ones can go.
  if ((await orderProductCount(id)) > 0) redirect(`/admin/products?err=${encodeURIComponent(`"${p.name}" has been bought, so it cannot be deleted. Use Hide to take it out of the shop.`)}`);
  await db.delete(products).where(eq(products.id, id)).run();
  await removeAsset(p.fileName);
  refresh();
  redirect("/admin/products?deleted=1");
}

export async function toggleProduct(id: number) {
  await requireAdmin();
  await db.update(products).set({ active: sql`not ${products.active}` }).where(eq(products.id, id)).run();
  refresh();
  redirect("/admin/products");
}

/* ---------------- Categories ---------------- */

function catResult(msg: string, kind: "ok" | "err"): never {
  redirect(`/admin/categories?${kind}=${encodeURIComponent(msg)}`);
}

export async function addCategory(fd: FormData) {
  await requireAdmin();
  const name = txt(fd, "name", 40);
  if (name.length < 2) catResult("Category names need at least 2 characters.", "err");
  const slug = slugify(name);
  if (await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, slug)).get()) catResult("That category already exists.", "err");
  await db.insert(categories).values({ name, slug }).run();
  refresh();
  catResult(`Added "${name}".`, "ok");
}

export async function renameCategory(id: number, fd: FormData) {
  await requireAdmin();
  const name = txt(fd, "name", 40);
  if (name.length < 2) catResult("Category names need at least 2 characters.", "err");
  const slug = slugify(name);
  if (await db.select({ id: categories.id }).from(categories).where(and(eq(categories.slug, slug), ne(categories.id, id))).get()) catResult("Another category already uses that name.", "err");
  await db.update(categories).set({ name, slug }).where(eq(categories.id, id)).run();
  refresh();
  catResult("Category renamed.", "ok");
}

export async function deleteCategory(id: number) {
  await requireAdmin();
  await db.delete(categories).where(eq(categories.id, id)).run(); // products keep existing, they just lose the category
  refresh();
  catResult("Category deleted. Its products are now uncategorised.", "ok");
}

/* ---------------- Orders ---------------- */

export async function updateOrderStatus(orderId: number, fd: FormData) {
  await requireAdmin();
  const status = txt(fd, "status", 20);
  if (!(ORDER_STATUSES as readonly string[]).includes(status)) redirect(`/admin/orders/${orderId}?error=Unknown+status`);
  if (!(await db.select({ id: orders.id }).from(orders).where(eq(orders.id, orderId)).get())) redirect("/admin/orders");
  // "refunded" switches the customer's downloads off. "completed" switches them back on. Money is refunded in your payment provider, not here.
  await db.update(orders).set({ status }).where(eq(orders.id, orderId)).run();
  refresh();
  redirect(`/admin/orders/${orderId}?updated=1`);
}
