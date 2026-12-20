# 4. The database

## What it is

A database is where the shop remembers things: products, orders, customers. This project uses **SQLite**, which stores everything in **one file**: `data/shop.db`.
There is nothing to install or log in to. The tool that talks to it is **Drizzle ORM**, which lets the code work with the database safely.

Your `data` folder contains:

| File | What it is |
| ---- | ---------- |
| `shop.db` (and `shop.db-wal`, `shop.db-shm`) | The database. The two extra files are normal while the shop runs. |
| `uploads/` | Preview images you uploaded in the admin (public) |
| `assets/` | **The files you sell.** Private: only sent to people who bought them. **Back this up.** |
| `.auth-secret` | A random key created on first run that keeps logins secure |

Never share or commit this folder. `data/assets` contains the files you sell.

## The tables

Defined in `src/db/schema.ts` (that file is the single source of truth).

| Table | One row is... | Main columns |
| ----- | ------------- | ------------ |
| `users` | an account | `email`, `name`, `password_hash`, `role` (`customer` or `admin`) |
| `categories` | a category | `name`, `slug` |
| `products` | a product | `name`, `price_cents`, `compare_at_cents`, `sku`, `format`, `software`, `file_name`, `file_label`, `file_size`, `category_id`, `image`, `featured`, `active` |
| `orders` | one checkout | `number`, `token` (the secret in the download link), `name`, `email`, `status` (`completed` or `refunded`), `total_cents` |
| `order_items` | one product in an order | `order_id`, `product_id`, `name`, `sku`, `unit_price_cents` |

Two design choices worth knowing:
- **Money is stored in cents** (`1999` means 19.99). Whole numbers never have rounding mistakes.
- **Orders copy the asset name, SKU and price** at the moment of purchase. Sold assets cannot be deleted, so buyers always keep their downloads.

## Commands

| Command | Use it to |
| ------- | --------- |
| `npm run db:setup` | Create the database and add sample data. Run once on a new copy. |
| `npm run db:migrate` | Apply database changes (safe to run any time, it only does what is missing). |
| `npm run db:seed` | Add the sample products and users again (it does nothing if products already exist). |
| `npm run db:reset` | **Delete** the database file. All products, orders and users are lost. Then run `db:setup`. |
| `npm run db:generate` | After you edit `schema.ts`, write the matching migration file. |

## Looking at your data

The easiest way: Drizzle's built-in viewer.

```bash
npx drizzle-kit studio
```

Open the link it prints. You can browse and edit rows in a web page. Stop it with `Ctrl + C`.

## Backups

Stop the store (or use the safe command below) and copy the **whole `data` folder** (database, asset files, images) somewhere safe.
To back up while the shop is running, use SQLite's own command (needs the `sqlite3` tool):

```bash
sqlite3 data/shop.db ".backup 'backup.db'"
```

Back up regularly. To restore, stop the shop and put the files back in `data/`.

## Changing the structure: a worked example

Say you want each asset to have a **creator name**.

1. In `src/db/schema.ts`, inside `products`, add a line:

   ```ts
   creator: text("creator"),
   ```
2. `npm run db:generate` creates a new file in `drizzle/` with the SQL. Open it and check it looks right.
3. `npm run db:migrate` applies it to your database.
4. Add a "Creator" field to `src/components/ProductForm.tsx`, read it in `src/app/actions/admin.ts` (in `saveProduct`), and show it on the product page.

Commit the new `drizzle/` file with your code. On a live server, run `npm run db:migrate` after each update.

## Moving online: Turso (free hosted SQLite)

The database code uses libSQL, which reads a plain SQLite file on your computer and a hosted **Turso** database online. Nothing changes in the code: set `DATABASE_URL` and `DATABASE_AUTH_TOKEN` and the shop uses Turso. Full steps: [guide 7, Vercel with a free database](07-deploy-vercel-free.md).

Run the scripts against Turso from your computer by putting the two variables in front of the command, for example `DATABASE_URL=libsql://... DATABASE_AUTH_TOKEN=... npm run db:migrate`.

## Moving to PostgreSQL (advanced, untested)

Choose Postgres only if you need it (several servers, managed backups with Neon or Supabase). This is a **port, not a switch**, and the steps below were **not tested**. Budget an hour.

1. `npm i pg && npm i -D @types/pg`, then `npm rm @libsql/client`.
2. `drizzle.config.ts`: set `dialect: "postgresql"` and `dbCredentials: { url: process.env.DATABASE_URL! }`. Delete the `drizzle/` folder (those files are SQLite-specific).
3. Rewrite `src/db/schema.ts` with `pgTable`, `integer(...).primaryKey().generatedAlwaysAsIdentity()`, `text`, `timestamp`, `boolean` from `drizzle-orm/pg-core`.
4. `src/db/index.ts`: use `drizzle` from `drizzle-orm/node-postgres` with a `pg` `Pool`. `scripts/migrate.ts` uses the `node-postgres` migrator.
5. Queries are already `async`. Replace `.get()` with `.limit(1)` and take `[0]`, and `.all()`/`.run()` with a plain `await`.
6. Swap `like` for `ilike` in `listProducts` so search ignores capital letters.
7. `npm run db:generate && npm run db:migrate && npm run db:seed`.
