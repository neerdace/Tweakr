# 08 · Turso and R2 explained for beginners

This guide explains the two free services that run your online shop, in plain words, and shows how to use them day to day. You do not need to know anything about databases.

- **Turso** is where your shop's **information** lives: products, prices, orders, accounts.
- **R2** (from Cloudflare) is where your shop's **files** live: the asset files people buy and the product photos.

If you want the full "put my shop online" walkthrough, use [guide 7](07-deploy-vercel-free.md). This guide is the "what is all this and how do I live with it" companion.

---

## 1. The big picture

Think of a real shop:

| In a real shop | In your online shop | Service |
|---|---|---|
| The notebook with prices and customer orders | The **database** | **Turso** |
| The back room with the boxes you hand to customers | The **file storage** | **R2** |
| The shop window and the person at the till | The **website** | **Vercel** |

When a visitor opens your shop, Vercel runs the website. The website asks Turso "which products do I show?" and shows them. When someone buys and presses Download, the website asks Turso "did this person really buy it?" and, if yes, sends them to R2 to pick up the file.

```
Visitor  ->  Vercel (website)  ->  Turso   (products, orders, accounts)
                    |
                    +----------->  R2      (asset files, product photos)
```

Why not keep everything inside Vercel? Vercel's servers forget everything saved on them. A database file or an uploaded asset would vanish. So the information and the files live in two other places that do not forget.

## 2. Turso: your database

### What is a database?

A database is a set of tables, like spreadsheets, that the website reads and writes quickly and safely. Your shop has five:

| Table | What is in it | Example |
|---|---|---|
| `users` | Accounts (customers and the admin) | email, password (scrambled, never readable), role |
| `categories` | The shop sections | LUTs, Presets, Overlays, Sound, Templates |
| `products` | Every asset for sale | name, price, format, software, which file belongs to it |
| `orders` | Every purchase | buyer name and email, total, completed or refunded |
| `order_items` | What was in each order | which products, at what price |

Passwords are scrambled (hashed). Nobody can read them, not even you.

### What is Turso?

Turso hosts your database on the internet so your website can reach it from anywhere. It is built on SQLite, the same simple database your shop uses on your own computer. That is why the same code works in both places.

### Free plan (checked December 2026)

- 5 GB of data. A shop's data is tiny, so this is a huge amount.
- It does not go to sleep when nobody visits.
- No credit card was needed to sign up when this was checked.
- The free amounts are described as permanent, but companies can change plans. Check [turso.tech/pricing](https://turso.tech/pricing) now and then.

### The two secrets you get from Turso

| Name | What it is | Looks like |
|---|---|---|
| **URL** | The address of your database | `libsql://cutbin-yourname.turso.io` |
| **Token** | The key that lets your website in | A very long text starting with `ey...` |

The URL is not secret. **The token is a password.** Never put it on GitHub, in a screenshot or in a chat. In your shop they are the settings `DATABASE_URL` and `DATABASE_AUTH_TOKEN`.

### Everyday Turso tasks

**See your data.** Log in at [turso.tech](https://turso.tech), open your database and look for the **Data** or **Shell** tab. You will see your tables and rows. Look, but do not edit by hand unless you know why. Use the admin panel of your shop for normal changes. Menu names on websites change, so look for the closest one.

**Make a backup (do this monthly).** With the Turso command line installed:

```bash
turso db shell cutbin .dump > backup-2026-12.sql
```

This saves everything as a text file. Keep it somewhere safe, away from the project folder.

**Count your orders (a safe look-around).**

```bash
turso db shell cutbin "SELECT status, COUNT(*) FROM orders GROUP BY status"
```

**Make a new token** (for example if you leaked the old one):

```bash
turso db tokens create cutbin
```

Then put the new token in Vercel (Settings > Environment Variables > `DATABASE_AUTH_TOKEN`) and press **Redeploy**.

**Start over on a test database.** For a Turso database, delete it in the dashboard and create a new one, then run the setup again ([guide 7, Step 4](07-deploy-vercel-free.md)). The command `npm run db:reset` only works on the file on your own computer and refuses to touch Turso, so you cannot wipe your live shop by accident.

### When you change the database structure

If you ever add a field (for example, a "licence type" for products), the flow is:

1. Edit `src/db/schema.ts`.
2. `npm run db:generate` (writes a small instruction file into `drizzle/`).
3. Run it on Turso with `DATABASE_URL=... DATABASE_AUTH_TOKEN=... npm run db:migrate`.

It is safe to run `db:migrate` again. It only applies what is new.

## 3. R2: your file storage

### What is R2?

R2 is Cloudflare's file storage. Think of an endless folder on the internet. You put files in; you get files out. Your shop keeps two kinds of files in one **bucket** (a bucket is just the name for your folder):

| Folder in the bucket | What is in it | Who can get it |
|---|---|---|
| `assets/` | The files people buy | Only buyers, through the shop, for two minutes at a time |
| `images/` | Product preview photos | Everyone, but only through your shop's address |

The bucket itself is **private**. There is no public address that lists your files. Your shop is the only door.

### How a download works (so you can trust it)

1. A buyer presses **Download** on their order page.
2. The shop checks: is this a real order, is it not refunded, is this file part of it?
3. If yes, the shop asks R2 for a link that works for **two minutes** and sends the buyer there.
4. The file comes straight from R2. Cloudflare charges nothing for downloads, and your Vercel plan does not spend bandwidth.

A link copied and shared later stops working after two minutes. A refunded order cannot download any more.

### Free plan (checked December 2026)

- 10 GB of files, renewed every month with no end date.
- 1 million uploads and 10 million reads a month.
- Downloads are free, however many.
- Cloudflare may ask for a payment method to switch R2 on. You are not charged inside the free amounts. Check [the R2 pricing page](https://developers.cloudflare.com/r2/pricing) for the current rules.

### How much is 10 GB?

| What you sell | Typical size | How many fit in 10 GB |
|---|---|---|
| LUT packs | 1 to 20 MB | about 500 to 10,000 |
| Preset packs | 5 to 50 MB | about 200 to 2,000 |
| Sound effect packs | 50 to 300 MB | about 30 to 200 |
| Video overlay packs | 100 MB | about 100 |

These sizes are rough examples, not measurements. Rule of thumb: zip files before uploading, and sell the editable files, not hours of finished video.

### The settings you get from R2

| Setting in Vercel | What it is | Example |
|---|---|---|
| `S3_ENDPOINT` | Your R2 address | `https://abc123.r2.cloudflarestorage.com` |
| `S3_BUCKET` | The bucket name | `cutbin-files` |
| `S3_ACCESS_KEY_ID` | Like a username for the shop | A short random text |
| `S3_SECRET_ACCESS_KEY` | Like its password. **Shown only once** when you create it | A long random text |
| `S3_REGION` | Always `auto` for R2 | `auto` |

Treat the secret key like a password. If you lose it, create a new API token in Cloudflare and update Vercel.

### What is CORS? (the one confusing part)

When you upload a big file in the admin panel, your **browser** sends it straight to R2. This is how files up to 100 MB work, because Vercel itself only accepts about 4.5 MB per request. Browsers refuse to talk to another website unless that website says "yes, this site may". That permission is called **CORS**. You set it once in the bucket:

1. Cloudflare dashboard > R2 > your bucket > **Settings** > **CORS policy**.
2. Paste the rule from [guide 7, Step 5b](07-deploy-vercel-free.md), with your real shop address.

If the upload shows an error that mentions CORS, this rule is missing or the address in it is wrong (a slash at the end, `http` instead of `https`, or a different domain).

### Everyday R2 tasks

**Add or replace a file:** use the admin panel (Products > edit > Replace the file). Do not upload by hand into the bucket. The shop names files with random names so they cannot be guessed, and the database remembers which name belongs to which product.

**See how much space you used:** Cloudflare dashboard > R2 > your bucket shows the size.

**Remove a product's file:** delete or hide the product in the admin panel. Products that were already sold can only be hidden, so past buyers keep their downloads.

**Back up:** keep the original files on your own computer. For a copy of the whole bucket, the free tool [rclone](https://rclone.org) can copy an R2 bucket to a folder.

## 4. What it costs if you grow

You stay free until you pass the limits.

- **Turso:** you will almost certainly never reach 5 GB of orders and products.
- **R2:** past 10 GB it charges a small amount per extra GB each month (about 1.5 US cents at the time of writing). Downloads stay free.

Set a spending alert in the Cloudflare dashboard if you ever add a card. Prices change, so check before you rely on them.

## 5. Safety rules (read once)

1. **Never put tokens or keys in GitHub.** They live only in Vercel's Environment Variables and in your private `.env.local`, which is never uploaded.
2. **Use a strong admin password** and change the default one from the sample data.
3. **Keep a monthly backup** of the database (`.dump`) and keep your original asset files.
4. **If a key leaks**, make a new one first (Turso token, or R2 API token), update Vercel, redeploy, then delete the old one.
5. **Do not edit tables by hand** in the Turso dashboard unless you are following a guide.

## 6. When something goes wrong

| What you see | Most likely cause | What to do |
|---|---|---|
| The whole shop shows a server error | Wrong or missing `DATABASE_URL` or token | Compare them to Turso's values in Vercel. No spaces, no quotes. Redeploy |
| "no such table" | Tables not created in Turso | Run `npm run db:setup` with the Turso values ([guide 7, Step 4](07-deploy-vercel-free.md)) |
| Upload shows a CORS message | Bucket CORS rule missing or wrong address | Fix the rule (section 3 above) |
| "Storage refused the file (403)" | Wrong keys, or the token is limited to another bucket | Make a new R2 API token for this bucket and update Vercel |
| "S3 storage is not set up" | The `S3_...` settings are missing | Add them in Vercel and redeploy |
| Download says the file is missing | The product's file was never uploaded, or the bucket is wrong | Edit the product and upload the file again |
| Photos missing but products show | Image not uploaded, or wrong bucket | Re-upload the photo in the admin panel |
| Everything worked, then stopped | Free limit reached, or a token expired or was deleted | Check the usage pages of Turso and Cloudflare, then the tokens |

## 7. Words you will see

| Word | Plain meaning |
|---|---|
| **Database** | Organised tables of information the shop reads and writes |
| **SQLite** | A small, simple kind of database. Your shop uses it |
| **libSQL** | Turso's version of SQLite that works over the internet |
| **Turso** | The company that hosts your database |
| **Bucket** | A named folder in R2 that holds your files |
| **Object** | One file stored in a bucket |
| **S3** | A standard way to talk to file storage. R2 copies it, so shop code written for S3 works with R2 and others |
| **Endpoint** | The internet address of the storage |
| **Token / API key** | A password made for a program instead of a person |
| **CORS** | The browser safety rule that decides which sites may talk to which |
| **Signed link** | A download link that proves it is allowed and stops working after a short time |
| **Environment variable** | A setting you give Vercel privately (like `DATABASE_URL`) |
| **Migration** | A small instruction file that changes the database structure |
| **Dump / backup** | A text file containing all your data, so you can restore it |
| **Egress** | Data going out from storage, such as downloads. R2 charges nothing for it |
| **Free tier** | The amount a service gives for free each month |

## 8. Quick checklist for a healthy shop

- [ ] Turso database created, URL and token saved in a password manager
- [ ] `npm run db:setup` ran against Turso once
- [ ] R2 bucket is **private**, CORS rule added, API token limited to this bucket
- [ ] All settings added in Vercel and the site redeployed
- [ ] Test purchase done: file downloads
- [ ] Admin password changed from the default
- [ ] First backup made (`.dump`) and original files kept
