# 2. Admin guide: running your store

Open `/admin` on your site (on your computer: <http://localhost:3000/admin>) and log in with an **admin** account.
Customers cannot open these pages: anyone who is not an admin is sent away.

The left menu has five places: **Dashboard**, **Products**, **Add product**, **Orders**, **Categories**.
*View store* opens your store in a new tab.

## Dashboard

Shows revenue (refunded orders do not count), total and refunded orders, how many assets are live, your recent orders and your **best sellers**.
A red notice appears if a visible asset has no file attached, because nobody can buy it.

## Add an asset

Menu: **Add product**. This is a page of its own, so you can fill it in calmly.

| Field | What to enter |
| ----- | ------------- |
| **Product name** | What customers see. Example: `Golden Hour LUT Pack` |
| **Description** | What is inside, the look or style, how to install it, what software it needs. Line breaks are kept. |
| **Price** | What the customer pays. Write `19.99`, not `$19.99`. Write `0` for a free asset. |
| **Old price (optional)** | If you enter a price **higher** than the real price, the asset gets a SALE tag and the old price is crossed out. |
| **SKU** | Your own unique code, like `LUT-1001`. No spaces. Two products cannot share one. |
| **Category** | Where it appears in the store menu. You can leave it empty. |
| **What is inside** | Short text shown as "You get", for example `24 .cube LUTs, 4K`. |
| **Works with** | Software names, for example `Premiere Pro, DaVinci Resolve`. Shown on the card and the product page. |
| **Asset file** | **The file buyers download.** Required. Up to 100 MB. To sell several files, put them in one ZIP. |
| **Preview image** | A JPG, PNG or WebP up to 2 MB, **or** a link to an image online. Square works best. With none, the store shows simple artwork. |
| **Show in the shop** | Untick to keep it saved but invisible to customers. |
| **Feature on the home page** | Tick to put it in the "Editor picks" section. |

Allowed file types: ZIP, 7Z, RAR, CUBE, 3DL, XMP, LRTEMPLATE, DNG, MP4, MOV, WEBM, WAV, MP3, FLAC, PSD, MOGRT, AEP, PRPROJ, DRP, TTF, OTF, PNG, JPG, PDF.
Programs and scripts (such as `.exe`) are refused on purpose. If your type is not on the list, put it in a ZIP.

Press **Add product**. You return to the product list with a green message. The asset is already live.
If something is wrong (for example a price that is not a number), a red message explains what to fix and your typing is kept.
The one thing the browser forgets is the chosen files: choose them again.

The asset file is stored privately in `data/assets`. There is no public link to it: only people who bought it can download it.

## Edit, update, hide and delete

Menu: **Products**.

- **Edit:** change anything and press **Save changes**.
- **Release a new version:** edit the asset and choose a new file under *Replace the file*. **Everyone who already bought it gets the new file** the next time they download. The old file is deleted.
- **Hide / Show:** takes an asset out of the store without deleting it. People who bought it can still download it.
- **Delete:** works only for assets **nobody has bought**. Once something has been sold, use **Hide** so buyers keep their downloads.
- Use the search box to find an asset by name, SKU, software or category.

## Orders

Menu: **Orders**. Filter by status with the buttons at the top. Open an order to see what was bought, the customer's name and email, and a link to their download page.

| Status | Meaning |
| ------ | ------- |
| **completed** | The customer can download their files. |
| **refunded** | Downloads for this order are switched off. You can switch it back to *completed* at any time. |

**Refunding:** this page only switches the downloads off. It does not move money. When you take real payments, return the money in your payment provider (for example Stripe) as well.

If a customer loses their link, open their order here and press **Customer's download page**, then send them that link.

## Categories

Menu: **Categories**. Add a category, rename it inline, or delete it. Deleting a category never deletes assets:
they just become uncategorised.

## Your account

- **Change your password:** open the store, click *Account*, then *Change password*. **Do this first** if you use the sample password.
- **Add another admin:** in the terminal run
  `npm run admin:create -- teammate@example.com "a-strong-password" "Teammate Name"`.
  If that email already has an account it becomes an admin.
- Regular customers can register themselves at `/register`. They never become admins on their own.
