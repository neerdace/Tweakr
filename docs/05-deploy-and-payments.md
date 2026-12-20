# 5. Going live and taking payments

## Before you go live (checklist)

- [ ] Changed the admin password (Account, then Change password) or created your own admin with `npm run admin:create`
- [ ] Set your `STORE_NAME` and `STORE_CURRENCY` in `.env.local` (or your host's settings)
- [ ] **Connected real payments** (see below) or changed `PAYMENT_NOTE`. Until then the checkout gives files away for free.
- [ ] Deleted the sample customer, or at least know it exists (`customer@shop.local`)
- [ ] Replaced the sample assets with yours (or hid them in **Products**). The sample files only contain a readme.
- [ ] Your site runs on **HTTPS** (every host below does this for you)
- [ ] You have a backup plan for the `data` folder ([guide 4](04-database.md))

## Run the production version

```bash
npm install
npm run build
npm run db:migrate      # creates or updates the database
npm run start           # serves on port 3000
```

`npm run dev` is only for working on the shop. `npm run start` is the fast version for real customers.
To remove the sample products on a real server, skip `db:seed`, or hide the products in the admin.
(You then need an admin: `npm run admin:create -- you@mail.com "strong-password" "Your Name"`.)

## Where to host it

Because the store saves its database, your sold files and images in the **`data` folder**, it needs a server with a **disk that is kept**.

| Option | Good for | Notes |
| ------ | -------- | ----- |
| A small VPS (DigitalOcean, Hetzner, Linode, any Linux server) | Full control, cheap | Install Node 22, copy the project, run it with `pm2` or `systemd`, put Caddy or Nginx in front for HTTPS |
| Railway, Render, Fly.io | Easier | Create a **persistent volume** and mount it at `/app/data` (or wherever your `data` folder is). Without a volume your database disappears on every deploy. |
| Vercel | **Yes, with free Turso and R2** | Their disks are temporary, so the database goes to Turso and files go to R2, B2 or Vercel Blob. The code switches by itself. Follow [guide 7](07-deploy-vercel-free.md). |
| Netlify | Not set up | Same disk problem. Use Turso for the database; file storage would need code changes in `src/lib/uploads.ts`. |

Environment variables to set on the host: `STORE_NAME`, `STORE_CURRENCY`, `PAYMENT_NOTE`, and, if the disk is temporary, `AUTH_SECRET`. If your proxy limits upload size (Nginx defaults to 1 MB), raise it, for example `client_max_body_size 110m;`.

### A simple VPS recipe

```bash
# on the server, in the project folder
npm install && npm run build && npm run db:migrate
npm i -g pm2
pm2 start "npm run start" --name shop
pm2 save && pm2 startup
```

Then point a domain at the server and use [Caddy](https://caddyserver.com) for automatic HTTPS: a `Caddyfile` with
`yourshop.com { reverse_proxy localhost:3000 }` is enough.

### Updating the live shop later

```bash
# upload the new code, then:
npm install && npm run build && npm run db:migrate && pm2 restart shop
```
Your `data` folder is never touched by an update.

## Payments

**Right now there is no payment.** Checkout creates the order, marks it `completed` and unlocks the downloads. That is for trying the store out. Do not launch like this unless the assets are meant to be free.

### Adding card payments with Stripe (outline for a developer)

1. Create a Stripe account and install the library: `npm i stripe`. Put `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in `.env.local`.
2. In `src/app/actions/checkout.ts`, `placeOrder` currently creates the order straight away. Change it to: validate the form, re-read prices from the database (it already does),
   create a Stripe **Checkout Session** with those items, keep the cart and email in the session `metadata`, and `redirect(session.url)`.
3. Add `src/app/api/stripe/webhook/route.ts`. When Stripe sends `checkout.session.completed`, **verify the signature**, then create the order (reuse the transaction in `placeOrder`, set `paymentMethod` to `STRIPE`) as `completed`.
   **Only the webhook should create paid orders.** Never trust the browser coming back from Stripe.
4. Show the order page after payment by looking the order up from the session id, and update `PAYMENT_NOTE`.
5. Refunds: press *Refund* in Stripe, then switch the order to `refunded` in the admin to turn the downloads off. (A webhook for `charge.refunded` can do this automatically.)

PayPal and Lemon Squeezy follow the same pattern: pay first, then create the `completed` order from the provider's confirmation.

### Sending emails (download links)

Add a provider such as Resend or Postmark and email `/order/<token>` when the order is created, so buyers keep their link.

## Security notes

- Passwords are hashed (bcrypt). Logins use a signed, `httpOnly` cookie. Every admin action re-checks that you are an admin.
- Preview images are checked by their real content (not just the file name) and limited to 2 MB. Asset files must be an allowed type and at most 100 MB, are stored under random names outside the public folder, and are only sent through `/download/...` to someone holding the secret link of a non-refunded order.
- Anyone who has an order link can download from it, so treat it like a receipt.
- Before a big launch add **rate limiting** on login (for example with a reverse proxy), and consider email verification and password reset, which are not included.
