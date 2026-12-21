import { and, asc, desc, eq, inArray, like, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { PAGE_SIZE } from "./constants";

const { products, categories, orders, orderItems } = schema;

export type ProductRow = typeof products.$inferSelect & { categoryName: string | null; categorySlug: string | null };

const productCols = {
  id: products.id, slug: products.slug, name: products.name, description: products.description,
  priceCents: products.priceCents, compareAtCents: products.compareAtCents, sku: products.sku,
  format: products.format, software: products.software, fileName: products.fileName, fileLabel: products.fileLabel, fileSize: products.fileSize, categoryId: products.categoryId, image: products.image,
  featured: products.featured, active: products.active, createdAt: products.createdAt,
  categoryName: categories.name, categorySlug: categories.slug,
};

const base = () => db.select(productCols).from(products).leftJoin(categories, eq(categories.id, products.categoryId));

export type ProductFilters = { q?: string; cat?: string; sort?: string; page?: number; includeInactive?: boolean; pageSize?: number };

export async function listProducts(f: ProductFilters) {
  const size = f.pageSize ?? PAGE_SIZE;
  const where: SQL[] = [];
  if (!f.includeInactive) where.push(eq(products.active, true));
  if (f.cat) where.push(eq(categories.slug, f.cat));
  const q = (f.q ?? "").replace(/[%_\\]/g, " ").trim().slice(0, 80);
  if (q) {
    const p = `%${q}%`;
    where.push(or(like(products.name, p), like(products.description, p), like(products.sku, p), like(categories.name, p))!);
  }
  const cond = where.length ? and(...where) : undefined;
  const order =
    f.sort === "price-asc" ? asc(products.priceCents)
    : f.sort === "price-desc" ? desc(products.priceCents)
    : f.sort === "name" ? asc(products.name)
    : desc(products.createdAt);

  const total = (await db.select({ n: sql<number>`count(*)` }).from(products).leftJoin(categories, eq(categories.id, products.categoryId)).where(cond).get())?.n ?? 0;
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(Math.max(1, f.page ?? 1), pages);
  const rows: ProductRow[] = await base().where(cond).orderBy(order, desc(products.id)).limit(size).offset((page - 1) * size).all();
  return { rows, total, pages, page };
}

export async function getProductBySlug(slug: string, includeInactive = false): Promise<ProductRow | undefined> {
  const cond = includeInactive ? eq(products.slug, slug) : and(eq(products.slug, slug), eq(products.active, true));
  return base().where(cond).get();
}

export async function getProductById(id: number): Promise<ProductRow | undefined> {
  return base().where(eq(products.id, id)).get();
}

export async function getProductsByIds(ids: number[]): Promise<ProductRow[]> {
  return ids.length ? base().where(inArray(products.id, ids)).all() : [];
}

export async function featuredProducts(n = 8): Promise<ProductRow[]> {
  return base().where(and(eq(products.active, true), eq(products.featured, true))).orderBy(desc(products.createdAt)).limit(n).all();
}

export async function newestProducts(n = 8): Promise<ProductRow[]> {
  return base().where(eq(products.active, true)).orderBy(desc(products.createdAt), desc(products.id)).limit(n).all();
}

export async function relatedProducts(p: ProductRow, n = 4): Promise<ProductRow[]> {
  if (!p.categoryId) return [];
  return base().where(and(eq(products.active, true), eq(products.categoryId, p.categoryId), sql`${products.id} != ${p.id}`)).limit(n).all();
}

export async function allCategories() {
 
export async function allCategories() {
  return db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      count: sql<number>`(
        select count(*)
        from products p
        where p.category_id = ${categories.id}
        and p.active = 1
      )`,
      total: sql<number>`(
        select count(*)
        from products p
        where p.category_id = ${categories.id}
      )`,
    })
    .from(categories)
    .orderBy(asc(categories.name))
    .all();
}
}

export type OrderWithItems = typeof orders.$inferSelect & { items: (typeof orderItems.$inferSelect)[] };

async function withItems(rows: (typeof orders.$inferSelect)[]): Promise<OrderWithItems[]> {
  return Promise.all(rows.map(async (o) => ({ ...o, items: await db.select().from(orderItems).where(eq(orderItems.orderId, o.id)).all() })));
}

export async function ordersForUser(userId: number): Promise<OrderWithItems[]> {
  return withItems(await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt), desc(orders.id)).all());
}

export async function getOrderByToken(token: string): Promise<OrderWithItems | undefined> {
  return (await withItems(await db.select().from(orders).where(eq(orders.token, token)).limit(1).all()))[0];
}

export async function getOrderById(id: number): Promise<OrderWithItems | undefined> {
  return (await withItems(await db.select().from(orders).where(eq(orders.id, id)).limit(1).all()))[0];
}

export async function listOrders(status: string | undefined, page: number, size = 15) {
  const cond = status ? eq(orders.status, status) : undefined;
  const total = (await db.select({ n: sql<number>`count(*)` }).from(orders).where(cond).get())?.n ?? 0;
  const pages = Math.max(1, Math.ceil(total / size));
  const p = Math.min(Math.max(1, page), pages);
  const rows = await db.select().from(orders).where(cond).orderBy(desc(orders.createdAt), desc(orders.id)).limit(size).offset((p - 1) * size).all();
  return { rows, total, pages, page: p };
}

export async function dashboardStats() {
  const n = async (q: PromiseLike<{ n: number } | undefined>) => (await q)?.n ?? 0;
  const [productsN, activeN, ordersN, refundedN, revenue, missingFile, topSellers, recent] = await Promise.all([
    n(db.select({ n: sql<number>`count(*)` }).from(products).get()),
    n(db.select({ n: sql<number>`count(*)` }).from(products).where(eq(products.active, true)).get()),
    n(db.select({ n: sql<number>`count(*)` }).from(orders).get()),
    n(db.select({ n: sql<number>`count(*)` }).from(orders).where(eq(orders.status, "refunded")).get()),
    n(db.select({ n: sql<number>`coalesce(sum(${orders.totalCents}), 0)` }).from(orders).where(sql`${orders.status} != 'refunded'`).get()),
    db.select({ id: products.id, name: products.name }).from(products).where(and(eq(products.active, true), sql`${products.fileName} is null`)).limit(8).all(),
    db
      .select({ id: products.id, name: products.name, sales: sql<number>`count(${orderItems.id})` })
      .from(orderItems)
      .innerJoin(products, eq(products.id, orderItems.productId))
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(sql`${orders.status} != 'refunded'`)
      .groupBy(products.id)
      .orderBy(desc(sql`count(${orderItems.id})`))
      .limit(6)
      .all(),
    db.select().from(orders).orderBy(desc(orders.createdAt), desc(orders.id)).limit(6).all(),
  ]);
  return { products: productsN, active: activeN, orders: ordersN, refunded: refundedN, revenue, missingFile, topSellers, recent };
}

/** True when the product can be bought: visible and has a file attached. */
export const isBuyable = (p: { active: boolean; fileName: string | null }) => p.active && !!p.fileName;

export async function orderProductCount(productId: number): Promise<number> {
  return (await db.select({ n: sql<number>`count(*)` }).from(orderItems).where(eq(orderItems.productId, productId)).get())?.n ?? 0;
}
