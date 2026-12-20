# Tweakr: a store for video and photo editing assets

Sell LUTs, Lightroom and Premiere presets, overlays, transitions, sound effects, music and title templates.
Customers browse, check out and **download the files instantly**. You run everything from a **separate admin panel**:
upload an asset file, add a preview image, set the price, and watch the orders come in.

Jet black, yellow, orange and white, with an interactive 3D hero and product viewers (three.js). Built with Next.js 15, React 19, TypeScript, Drizzle ORM and SQLite. **No separate database server to install.**

## What you get

| For customers | For you (the owner) |
| ------------- | ------------------- |
| Home page, asset shop with search, categories, sorting | Dashboard: revenue, orders, best sellers |
| Product pages: what is inside, which software, file size | **Add asset** page with file upload and preview image |
| Cart, checkout without an account | Edit, replace the file, hide, show, delete |
| Instant download page for every order, usable again later | Orders list, refund switch that turns downloads off |
| Optional account that lists all their downloads | Categories: add, rename, delete |
| Free assets (price 0), sale prices, interactive 3D hero (drag, click), 3D product viewers and tilting cards | Name, currency and checkout text in one settings file |

**Important: checkout is a demo.** It takes no money: the order is marked completed and the downloads unlock at once.
To charge cards, follow [docs/05](docs/05-deploy-and-payments.md) before you open the store to the public.
Also not included: emails, discount codes, reviews, license keys.

## Start in 5 steps

You need **Node.js 22 or newer**. Check with `node -v`. If it is missing, install the "LTS" version from <https://nodejs.org>.

1. Unzip the project and open a terminal **inside the folder**.
2. `npm install`
3. Copy the settings file: `cp .env.example .env.local`  (Windows PowerShell: `Copy-Item .env.example .env.local`)
4. `npm run db:setup`  (creates the database and adds 14 sample assets with small sample download files)
5. `npm run dev` and open <http://localhost:3000>

Admin panel: <http://localhost:3000/admin>

| Who | Email | Password |
| --- | ----- | -------- |
| Admin | `admin@shop.local` | `admin12345` |
| Sample customer | `customer@shop.local` | `customer12345` |

**Change the admin password before you put the store online** (log in, open *Account*, then *Change password*).
Next time you only need `npm run dev`.

## The guides (read in this order)

1. [Getting started](docs/01-getting-started.md): every step explained, what you should see, what to do if it fails
2. [Admin guide](docs/02-admin-guide.md): adding assets, handling orders and refunds, categories
3. [Make it yours](docs/03-customize.md): name, currency, checkout text, colours, text
4. [The database and files](docs/04-database.md): what is stored, where the asset files live, backups
5. [Going live and taking payments](docs/05-deploy-and-payments.md)
6. [Troubleshooting and glossary](docs/06-troubleshooting-and-glossary.md)
7. [Put it online on Vercel with a free database](docs/07-deploy-vercel-free.md): Turso (database) + Cloudflare R2 (10 GB of files), step by step
8. [Turso and R2 for beginners](docs/08-turso-and-r2-for-beginners.md): what they are, daily tasks, backups, safety, glossary

## Commands

| Command | What it does |
| ------- | ------------ |
| `npm run dev` | Runs the store on your computer at http://localhost:3000 and reloads when you edit files |
| `npm run build` then `npm run start` | Builds and runs the fast production version |
| `npm run db:setup` | Creates the database and loads sample data (run once) |
| `npm run db:reset` | Deletes the database file so you can start clean (then run `db:setup` again) |
| `npm run admin:create -- me@mail.com "password" "My Name"` | Makes a new admin, or turns an existing account into one |
| `npm run db:generate` / `npm run db:migrate` | Used when you change the database structure ([guide 4](docs/04-database.md)) |
| `npm run typecheck` | Checks the code for mistakes |

## Where things are

```
src/app/(store)/     the customer pages (home, shop, product, cart, checkout, order/downloads, account)
src/app/admin/       the admin panel (its own pages and layout)
src/app/download/    the secure route that sends a purchased file
src/app/actions/     the code that runs when a form is submitted (cart, checkout, admin changes)
src/components/      reusable pieces (header, product card, forms)
src/db/schema.ts     the database tables
src/lib/             settings, login, queries, upload helpers
src/app/globals.css  all colours, fonts and styling
data/                your database, asset files, preview images and login key (created automatically, never commit it)
drizzle/             database migration files
```
