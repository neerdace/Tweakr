import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`);

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  /** "customer" or "admin". Only admins can open /admin. */
  role: text("role").notNull().default("customer"),
  createdAt: createdAt(),
});

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  createdAt: createdAt(),
});

export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  /** Money is stored as whole cents (1999 = 19.99) to avoid rounding errors. */
  priceCents: integer("price_cents").notNull(),
  /** Optional "was" price. When higher than the price, the product shows as on sale. */
  compareAtCents: integer("compare_at_cents"),
  sku: text("sku").notNull().unique(),
  /** What the buyer gets, in plain words: "24 .cube LUTs", "MOGRT pack, 4K". */
  format: text("format").notNull().default(""),
  /** Software it works with, comma separated: "Premiere Pro, DaVinci Resolve". */
  software: text("software").notNull().default(""),
  /** The downloadable file. Stored privately in ASSET_DIR under a random name, never served directly. */
  fileName: text("file_name"),
  /** The name the buyer sees when downloading, for example "sunset-luts.zip". */
  fileLabel: text("file_label"),
  fileSize: integer("file_size").notNull().default(0),
  categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
  /** "/uploads/abc.jpg" (uploaded in the admin) or a full https:// link. Empty shows generated artwork. */
  image: text("image"),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  /** Inactive products are hidden from the shop but kept for old orders. */
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: createdAt(),
});

export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  /** Human friendly number such as ORD-10042. */
  number: text("number").notNull().unique(),
  /** Random token used in the confirmation link, so order pages cannot be guessed. */
  token: text("token").notNull().unique(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  email: text("email").notNull(),
  name: text("name").notNull(),
  /** completed (downloads work) or refunded (downloads are switched off). */
  status: text("status").notNull().default("completed"),
  paymentMethod: text("payment_method").notNull().default("DEMO"),
  subtotalCents: integer("subtotal_cents").notNull(),
  totalCents: integer("total_cents").notNull(),
  createdAt: createdAt(),
});

export const orderItems = sqliteTable("order_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  /** Name, SKU and price are copied so old orders stay correct if the product changes later. */
  name: text("name").notNull(),
  sku: text("sku").notNull(),
  unitPriceCents: integer("unit_price_cents").notNull(),
});

export type User = typeof users.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
