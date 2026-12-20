# 07 · Put your shop online on Vercel, with a free database

This guide takes you from "it works on my computer" to "anyone can open my shop link". Every service used here has a free plan. Follow the steps in order. Each step says how to check that it worked.

**Time needed:** about 30 minutes the first time.

## What you will use

| Part | Service | What it does | Free plan (checked December 2026) |
|---|---|---|---|
| Website | **Vercel** (Hobby plan) | Runs the shop | Free |
| Database | **Turso** | Stores products, orders and accounts | 100 databases, 5 GB, 500 million row reads and 10 million row writes a month. No credit card to start |
| Files | **Cloudflare R2** (recommended) | Stores the asset files you sell and the product photos | 10 GB storage, 1 million uploads and 10 million reads a month, **downloads are free at any volume**. The free amount renews every month and has no end date |
| Code | **GitHub** | Holds your code so Vercel can build it | Free |

"Lifetime free" here means the providers describe these free amounts as permanent, not a trial. Nobody can promise they never change, so check [turso.tech/pricing](https://turso.tech/pricing) and the [R2 pricing page](https://developers.cloudflare.com/r2/pricing) before you rely on the numbers.

### Where to put the files: the most free space

| Storage | Free space | Card needed? | Downloads | Verdict |
|---|---|---|---|---|
| **Cloudflare R2** | **10 GB**, permanent | Cloudflare may ask for a payment method to switch R2 on. You are not charged inside the free amount | **Free, unlimited** | **Best for a shop.** Buyers download from R2 and it costs you nothing |
| **Backblaze B2** | **10 GB**, permanent | No | Free up to 3x your stored size each month, then $0.01/GB | Best if you have no card |
| Tigris | 5 GB, permanent | No | Free | Works, smaller |
| Vercel Blob | 1 GB | No | 10 GB a month, then Blob is switched off for 30 days | Smallest. Only if you want everything inside Vercel |

All of the first three work with the same settings (`S3_...` in this guide). There is no single free service with more than about 10 GB permanently, so 10 GB is the practical maximum. To get more later, B2 and R2 cost about $0.006 to $0.015 per GB per month.

**Stretching 10 GB:** zip your files, keep preview photos small, and do not store videos you can host on YouTube (use them for previews, and sell the editable project files). A LUT or preset pack is usually 1 to 50 MB, so 10 GB holds hundreds.

### Why not just upload the folder and keep the SQLite file?

Vercel runs your site on short-lived servers with a read-only disk. A database file or an uploaded asset saved on that disk disappears. So online, the database lives in Turso and the files live in Blob. **The same code runs in both places**: on your computer it still uses the plain file and the `data` folder, and online it switches to Turso and Blob by itself when it finds the settings below. You do not change any code.

### Two honest warnings before you start

1. **Vercel's free Hobby plan is for personal, non-commercial projects.** It is fine for learning, a portfolio, a test shop or a demo. For a shop that takes real money, use Vercel's Pro plan (paid). Read [Vercel's fair use terms](https://vercel.com/docs/limits/fair-use-guidelines) to be sure.
2. **Free storage is 10 GB.** About a hundred 100 MB video packs fill it. R2 and B2 keep working past that and start to charge a few cents per extra GB, so set a spending alert in their dashboards if you add a card.

The checkout in this project is still a **demo** (no money is taken). Making it real is in [05 · Deploy and payments](05-deploy-and-payments.md).

**Not tested online:** this setup was built and tested on a computer, with a local database file and a local S3-compatible server that behaves like R2. I could not reach Turso, Cloudflare or Vercel from where it was written, so your first real deploy is the first real test. If a step fails, the Troubleshooting table at the bottom covers the likely causes.

---

## Step 1. Make sure it works on your computer first

If you have not done this yet, follow [01 · Getting started](01-getting-started.md) until you can open `http://localhost:3000`. If it does not work here, it will not work online either.

Then install the packages once (new ones were added for hosting):

```bash
npm install
```

## Step 2. Put the code on GitHub

1. Create a free account at [github.com](https://github.com).
2. Click **New repository**. Name it `cutbin`. Choose **Private**. Create it.
3. In your project folder, run:

```bash
git init
git add .
git commit -m "My shop"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/cutbin.git
git push -u origin main
```

**Check:** refresh the GitHub page. You should see your files.

**Check these are NOT there:** `.env.local`, `node_modules`, and the `data` folder. If you see `.env.local` on GitHub, stop, delete the repository and start again, because it holds secrets. If your project has no `.gitignore`, create one containing these lines before `git add`:

```
node_modules
.next
.env.local
data/*
!data/.gitkeep
next-env.d.ts
*.tsbuildinfo
```

## Step 3. Create the free database on Turso

You can use the website (no tools to install) or the command line. Pick one.

### Option A: website

1. Go to [turso.tech](https://turso.tech) and sign up (GitHub login is fine).
2. Click **Create database**. Name it `cutbin`. Choose the location closest to your customers.
3. Open the database. Copy its **URL**. It looks like `libsql://cutbin-yourname.turso.io`.
4. Click **Create token** (or **Generate token**). Choose full access. Copy the long token. **Treat it like a password.**

### Option B: command line

```bash
# macOS / Linux (Windows: use WSL, or Option A)
curl -sSfL https://get.tur.so/install.sh | bash
turso auth signup
turso db create cutbin
turso db show cutbin --url
turso db tokens create cutbin
```

The last two commands print the URL and the token. The buttons and menu names on the website change from time to time. If a name differs, look for the closest one.

Keep both values open in a notepad. You need them twice: in Step 4 and in Vercel.

## Step 4. Fill the database (run once, from your computer)

This creates the tables and your admin account in Turso. It does not change your local data.

**Mac or Linux:**

```bash
DATABASE_URL="libsql://cutbin-yourname.turso.io" \
DATABASE_AUTH_TOKEN="paste-your-token" \
ADMIN_EMAIL="you@example.com" \
ADMIN_PASSWORD="a-long-password-you-will-remember" \
SEED_SAMPLES=no \
npm run db:setup
```

**Windows (PowerShell):**

```powershell
$env:DATABASE_URL="libsql://cutbin-yourname.turso.io"
$env:DATABASE_AUTH_TOKEN="paste-your-token"
$env:ADMIN_EMAIL="you@example.com"
$env:ADMIN_PASSWORD="a-long-password-you-will-remember"
$env:SEED_SAMPLES="no"
npm run db:setup
```

**Check:** you should see `Database migrated (libsql://...)` and `Created the admin account and 5 categories (no sample products).`

- `SEED_SAMPLES=no` means no demo products. You add your own in the admin panel.
- Choose a **real password**. The default `admin12345` is public knowledge.
- Close the PowerShell window afterwards (or run `Remove-Item Env:DATABASE_AUTH_TOKEN`) so the token does not stay in that session.
- You can look at the data in the Turso website under your database's **Data** or **Shell** tab.

## Step 5. Create the Vercel project and the file storage

1. Go to [vercel.com](https://vercel.com) and sign up with GitHub (Hobby plan).
2. Click **Add New... > Project**. Import your `cutbin` repository.
3. **Do not press Deploy yet.** First open **Environment Variables** on that page and add these:

| Name | Value |
|---|---|
| `DATABASE_URL` | the `libsql://...` URL from Step 3 |
| `DATABASE_AUTH_TOKEN` | the token from Step 3 |
| `AUTH_SECRET` | a random text of 32+ characters (see below) |
| `STORE_NAME` | `Cutbin` (or your shop name) |
| `STORE_CURRENCY` | `USD` (or `EUR`, `GBP`, `NPR`, `INR`...) |

Make the `AUTH_SECRET` on your computer:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the output. **`AUTH_SECRET` is required on Vercel.** The server disk is temporary, so the app cannot create one for you.

4. Do Step 5b below to get the storage values, add them as variables too, **then** press **Deploy**. (You can also deploy first and add them later, then redeploy.)

### Step 5b. Create the file storage on Cloudflare R2 (10 GB free)

1. Go to [dash.cloudflare.com](https://dash.cloudflare.com), sign up, and open **R2 Object Storage** in the left menu. Cloudflare may ask you to add a payment method to turn R2 on. Inside the free amount you are not charged.
2. Click **Create bucket**. Name it `cutbin-files`. Keep it **private** (do not turn on the public address).
3. Note your **Account ID** (shown on the R2 page). Your endpoint is `https://YOUR_ACCOUNT_ID.r2.cloudflarestorage.com`.
4. On the R2 page click **Manage API tokens** (or **API**) > **Create API token**. Permission: **Object Read & Write**. Limit it to the `cutbin-files` bucket. Create it, then copy the **Access Key ID** and the **Secret Access Key**. The secret is shown only once.
5. Open your bucket > **Settings** > **CORS policy** > **Add**, and paste this (replace the address with your real Vercel address, you can add your own domain later):

```json
[
  {
    "AllowedOrigins": ["https://YOUR-PROJECT.vercel.app", "http://localhost:3000"],
    "AllowedMethods": ["PUT", "GET"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

   Your Vercel address is `https://` + the project name + `.vercel.app`, shown on the import page. If you do not know it yet, deploy first, then come back and add this rule.

   CORS is what lets your admin's browser send big files straight to the bucket. Without it, uploads fail with "Check the bucket CORS rule".

6. Add these variables in Vercel (Settings > Environment Variables):

| Name | Value |
|---|---|
| `S3_ENDPOINT` | `https://YOUR_ACCOUNT_ID.r2.cloudflarestorage.com` |
| `S3_BUCKET` | `cutbin-files` |
| `S3_ACCESS_KEY_ID` | the Access Key ID |
| `S3_SECRET_ACCESS_KEY` | the Secret Access Key |
| `S3_REGION` | `auto` |

### Other choice: Backblaze B2 (10 GB, no card)

Create a free account at [backblaze.com](https://www.backblaze.com/cloud-storage), make a **private** bucket, then **Application Keys > Add a new application key** limited to that bucket. Set `S3_ENDPOINT` to the address B2 shows for the bucket (like `https://s3.us-west-004.backblazeb2.com`), `S3_REGION` to the same region code (`us-west-004`), `S3_BUCKET` to the bucket name, and the key ID and key as `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`. Add the same CORS rule in the bucket settings (allow `PUT` and `GET` from your address, header `Content-Type`). B2 was not tested for this guide; it uses the same S3 settings as R2.

### Other choice: Vercel Blob (1 GB)

Only if you want everything inside Vercel. In your Vercel project open **Storage > Create > Blob**, name it, choose **Private** if asked, connect it to the project, and **Redeploy**. Vercel adds `BLOB_READ_WRITE_TOKEN` for you. If `S3_BUCKET` is also set, the S3 storage wins.

### Deploy

Now press **Deploy** (or **Redeploy** if you already did). The first build takes 1 to 3 minutes.

**Check:** open your `.vercel.app` link. The home page and the 3D hero should load.

## Step 6. Try it like a real owner

1. Open `https://YOUR-PROJECT.vercel.app/login` and log in with the admin email and password from Step 4.
2. Open **Admin > Add an asset**. Fill in the form, choose a small ZIP file and press **Add product**.
   - You will see "Uploading... 100%" then "Uploaded". Press **Add product** after that.
   - Big files go straight from your browser to the bucket. This is why files up to 100 MB work online even though Vercel limits normal uploads to about 4.5 MB.
3. Open the shop, add the product to the cart and check out. Your downloads page should open.
4. Press **Download**. The file should arrive. (With R2 the browser is sent to a download link that works for two minutes, so the file never uses your Vercel bandwidth.)

If all four work, you are live.

---

## Updating your shop later

Change code on your computer, then:

```bash
git add .
git commit -m "What I changed"
git push
```

Vercel builds and publishes again by itself. Products and orders live in Turso and Blob, so a new deploy never erases them.

If a change adds a database table (you edited `src/db/schema.ts`), run these on your computer:

```bash
npm run db:generate
DATABASE_URL="libsql://..." DATABASE_AUTH_TOKEN="..." npm run db:migrate
```

(`db:migrate` is safe to run again. It only applies what is new.)

## Your own domain name (optional)

In Vercel open **Settings > Domains**, type your domain and follow the DNS instructions it shows. Vercel adds the padlock (HTTPS) for free.

## Backups

- **Database:** run `turso db shell cutbin .dump > backup.sql`, or use the backup options in the Turso dashboard.
- **Files:** keep the original files on your computer. You can re-upload a file by editing the product. R2 and B2 can also be copied with free tools such as [rclone](https://rclone.org).

## Keeping the free plans free

- Watch the usage pages in Cloudflare (R2) and Turso. Add a spending alert if you add a card.
- Keep preview photos small (the form already limits them to 2 MB).
- Zip assets before uploading. Remove products you no longer sell.

## Troubleshooting

| What you see | Why | Fix |
|---|---|---|
| Build fails with a TypeScript or module error | A typo or missing install | Run `npm run typecheck` and `npm run build` on your computer. Fix what they show, then `git push` |
| "Could not create a login secret" | `AUTH_SECRET` is missing | Add it in Vercel settings and redeploy |
| Every page shows a server error right after deploying | The database is empty, or the URL or token is wrong | Run Step 4 again and compare `DATABASE_URL` and `DATABASE_AUTH_TOKEN` in Vercel (no spaces, no quotes) |
| `no such table` | The tables were not created in Turso | Run Step 4 (`npm run db:setup`) with the Turso values |
| "S3 storage is not set up" or "Blob storage is not set up" | The storage variables are missing, or you did not redeploy | Add the `S3_...` variables (or connect Blob) and redeploy |
| "Check the bucket CORS rule" | The bucket does not allow uploads from your site | Add the CORS rule from Step 5b with your exact Vercel address (no slash at the end) |
| "Storage refused the file (403)" | Wrong keys, or the API token is limited to another bucket | Create a new token for this bucket and update the Vercel variables |
| "The upload did not finish" | The tab was closed or the connection dropped | Choose the file again and wait for "Uploaded" |
| Upload error "Not allowed" | You are not logged in as admin | Log in again |
| Uploads stopped working | Free storage is full | Delete old files, or pay the few cents per extra GB |
| Product photos do not show | Wrong link or blocked by an extension | Open the photo link directly. Re-upload the image |
| Works locally but not online | Different settings | Compare your `.env.local` with the variables in Vercel |

## What is different online (and what is the same)

| | On your computer | On Vercel |
|---|---|---|
| Database | `data/shop.db` file | Turso (`DATABASE_URL`) |
| Asset files | `data/assets` folder | R2 or B2 bucket, private (`S3_...` variables) |
| Product photos | `data/uploads` folder | the same private bucket, shown through the shop |
| Login secret | made for you | you set `AUTH_SECRET` |
| `npm run db:reset` | deletes the local file | refuses to run (delete the Turso database in its dashboard instead) |

Nothing in the bucket is public. Buyers get a file only after the shop checks their order, and the link it hands out stops working after two minutes.

Next: [08 · Turso and R2 explained for beginners](08-turso-and-r2-for-beginners.md) explains what these two services are and how to look after them.
