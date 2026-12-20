# 6. Troubleshooting and glossary

## Troubleshooting

| What you see | Why, and what to do |
| ------------ | ------------------- |
| `npm: command not found` | Install Node.js (LTS) from nodejs.org, then open a new terminal. |
| `The engine "node" is incompatible with this module` | Your Node is older than 22. Install the LTS version. |
| Page says `no such table: products` | The database has not been created. Run `npm run db:setup`. |
| Store shows no assets | Run `npm run db:seed`, or add assets in the admin. |
| `Port 3000 is in use` | Another program is using it. Stop it, or run `npm run dev -- -p 3001`. |
| I forgot the admin password | Run `npm run admin:create -- you@mail.com "new-password-here" "Your Name"`. It resets that account and makes it an admin. |
| I opened `/admin` and was sent to the home page | The account you are logged in with is not an admin. Log out and use an admin account. |
| "The photo is larger than 2 MB" | That limit is for the preview image. Resize it (squoosh.app is free) and upload again. |
| "Upload a JPG, PNG or WebP photo" | The preview image is another type (for example HEIC or GIF). Export it as JPG or PNG. |
| "The asset file is larger than 100 MB" | Make the ZIP smaller or split it into two assets. To raise the limit, change `MAX_ASSET_BYTES` in `src/lib/uploads.ts` and `bodySizeLimit` in `next.config.mjs`. |
| ".xyz files cannot be sold here" | That file type is not on the allowed list. Put it in a ZIP. |
| "Choose the asset file buyers will download" | A new asset needs its file. Pick it and press Add product again. |
| A product shows NO FILE or "not available" | It has no file attached, so it cannot be bought. Edit it and upload one. |
| I cannot delete an asset | It has been bought. Use **Hide** so buyers keep their downloads. |
| A customer lost their download link | Open the order in the admin (*Orders*) and press *Customer's download page*. Send them that link. |
| "Another product already uses that SKU" | SKUs must be unique. Pick a different code. |
| I changed `.env.local` and nothing happened | Restart the shop: `Ctrl + C`, then `npm run dev`. |
| My assets, files and orders vanished after deploying | The host's disk is temporary. Mount a persistent volume on the `data` folder ([guide 5](05-deploy-and-payments.md)). |
| Everyone was logged out after a deploy | The login key in `data/.auth-secret` was lost. Keep the `data` folder, or set `AUTH_SECRET`. |
| A `libsql` or database error when starting | Use Node 22 or newer and run `npm install` again. The package ships ready-made files for Windows, Mac and Linux; the project's `.npmrc` stops npm from trying to compile anything. |
| Online (Vercel) problems | See the table at the end of [guide 7](07-deploy-vercel-free.md). |
| Fonts look plain | Fonts come from Google Fonts. Without internet the browser uses system fonts. |
| I want to start over | `npm run db:reset` then `npm run db:setup`. |

Still stuck? Copy the **exact** error text from the terminal when asking for help: it almost always names the problem.

## Glossary

- **Terminal / command line:** a window where you type commands. Everything starting with `npm` is typed there.
- **Node.js:** the program that runs the shop's code on your computer.
- **npm:** Node's installer and task runner. `npm install` gets libraries, `npm run x` runs a task.
- **Next.js:** the framework the shop is built with. It turns the files in `src/app` into web pages.
- **Database / SQLite:** where products, orders and users are stored. SQLite keeps it all in one file.
- **Drizzle ORM:** the tool the code uses to read and write the database safely.
- **Migration:** a small file that changes the database structure (adds a table or a column).
- **Seed:** starter data (sample products and users) added by `npm run db:seed`.
- **SKU:** "stock keeping unit", your own unique code for a product.
- **Slug:** the web-friendly name in a link (`/product/linen-table-lamp`).
- **Cents:** prices are stored as whole numbers of cents so that maths is exact.
- **LUT:** a colour lookup table (`.cube` file) that applies a colour grade to video.
- **Preset:** saved editing settings applied in one click (Lightroom `.xmp`).
- **MOGRT:** a motion graphics template for Premiere Pro.
- **Order token:** the secret part of an order link. Whoever has the link can download that order's files.
- **Environment variable / `.env.local`:** a private setting kept outside the code, such as the store name.
- **localhost:3000:** your own computer, port 3000. Only you can see it.
- **HTTPS:** the secure `https://` web address. Required for a real shop.
- **Admin:** an account that may use `/admin`. Customers cannot.
