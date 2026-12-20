# 1. Getting started

This guide assumes you have never run a Node.js project before. Each step says what to type and what you should see.

## What you need

- A computer with a **terminal** (Terminal on Mac and Linux, PowerShell on Windows).
- **Node.js 22 or newer.** This is the program that runs the shop. Check it:

  ```bash
  node -v
  ```

  You should see something like `v22.12.0`. If you get "command not found" or a number below 22, download the **LTS** installer from <https://nodejs.org>, install it, then open a **new** terminal window.
- A code editor is helpful but not required. [VS Code](https://code.visualstudio.com) is free.

## Step by step

### Step 1: Open the project folder in a terminal

Unzip the project. Then either:
- In VS Code: *File, Open Folder*, pick the project, then *Terminal, New Terminal*, **or**
- In a terminal, `cd` into the folder (for example `cd Downloads/shop`).

Check you are in the right place. This should list `package.json`:

```bash
ls            # Windows PowerShell: dir
```

### Step 2: Install the project's parts

```bash
npm install
```

This downloads the libraries the shop uses into a `node_modules` folder. It takes about a minute.
You may see lines starting with `npm warn` and a note about "vulnerabilities". Those are about developer tools and
do not stop the shop from working.

### Step 3: Create your settings file

```bash
cp .env.example .env.local
```
(Windows PowerShell: `Copy-Item .env.example .env.local`)

`.env.local` holds your private settings: store name, currency and the checkout text. The defaults work, so you can leave them for now.

### Step 4: Create the database

```bash
npm run db:setup
```

You should see:

```
Database migrated.
Seeded 14 products in 5 categories.
Admin login:    admin@shop.local / admin12345
Customer login: customer@shop.local / customer12345
```

This made a file `data/shop.db` (your database) and a folder `data/assets` holding the sample download files.

### Step 5: Start the shop

```bash
npm run dev
```

You should see `Ready` and a link. Open <http://localhost:3000> in your browser. You now have a working store.

To **stop** it press `Ctrl + C` in the terminal. To start again later, just run `npm run dev`.

## Take the tour (5 minutes)

1. **Browse:** click *Browse assets*, try the search box, the category list and *Sort*.
2. **Buy something:** open an asset, press *Add to cart*, open the cart, press *Checkout*, enter a name and email, and press *Complete order*.
   No payment is taken (it is a demo checkout). You land on a page with a **Download** button. Press it: a small sample ZIP downloads.
   Save that page's link: it is how a customer downloads again later.
3. **Admin:** open <http://localhost:3000/admin>, log in as `admin@shop.local` / `admin12345`.
4. In the admin, open **Orders**, open the order you just made and switch it to *refunded*.
   Reload the customer's page: the download button is gone. Switch it back to *completed* and it returns.
5. Open **Add product**, upload your own file (see [guide 2](02-admin-guide.md)), then find it in the store and buy it.

## If something goes wrong

- `npm: command not found` → Node.js is not installed (see top of this page).
- `The engine "node" is incompatible` → your Node is older than 22. Install the LTS version.
- `Port 3000 is in use` → another program is using it. Close it, or run `npm run dev -- -p 3001` and open port 3001.
- Anything else: [Troubleshooting](06-troubleshooting-and-glossary.md).
