# 3. Make it yours

## Store name, currency and checkout text (no coding)

Open `.env.local` in a text editor. Change the values, **save**, then **restart** the store (`Ctrl + C`, then `npm run dev`).

```
STORE_NAME=Cutbin          # shown in the header, footer and browser tab
STORE_CURRENCY=USD         # USD, EUR, GBP, NPR, INR, ...
PAYMENT_NOTE=Demo checkout: no payment is taken. Your downloads unlock right away.
```

`PAYMENT_NOTE` is the text customers read in the *Payment* box at checkout. Rewrite it when you connect real payments.
Changing these does not change old orders.

## Colours and fonts

Everything visual lives in one file: `src/app/globals.css`. At the top you will find the colour "tokens". The store uses one dark look: jet black, yellow, orange and white.

```css
:root {
  --bg: #0a0a0a;        /* jet black page */
  --panel: #141414;     /* cards and boxes */
  --ink: #ffffff;       /* main text */
  --accent: #ffd60a;    /* yellow: buttons and highlights */
  --accent-ink: #0a0a0a;/* text on yellow buttons */
  --sale: #ff6a00;      /* orange: sale tags, cart counter, glows */
}
```

Change a value, save, and the browser updates. The little preview artwork on products uses the same colours, defined in `src/components/ProductImage.tsx` (the `PALETTES` list).
The admin sidebar's black is `.side { background: #000000 }` in the same file.

## The 3D parts

- **Interactive hero (home page):** a glowing 3D film reel, a strip of frames, rings, a moving grid floor and one cube per category, drawn with three.js and a bloom glow in `src/components/HeroScene.tsx`. Colours are the constants `YELLOW`, `ORANGE`, `WHITE` and `BLACK` near the top of that file.
  - **Drag** the scene to spin it. It keeps turning for a moment after you let go.
  - **Hover** a cube to see its category name. **Click** it to open that category in the shop.
  - The camera glides in when the page loads and the scene follows the mouse a little.
  - It pauses when scrolled out of view, shows one still picture if the visitor prefers reduced motion, and disappears on a browser without WebGL.
  - The glow strength is the first number in `new UnrealBloomPass(...)`. Lower it for a calmer look.
  - To remove it, delete `<HeroScene ... />` from `src/app/(store)/page.tsx`.
- **3D product viewer (product pages):** each category has its own model in `src/components/ProductViewer3D.tsx`: a colour cube for LUTs, sliders for presets, glowing orbs for overlays, an equaliser for sound and stacked frames for templates. Drag to rotate. A **3D / Art** switch (`src/components/ProductMedia.tsx`) lets the visitor flip to the product picture. Products without an uploaded preview image open in 3D, products with one open on the picture.
- **Cursor glow:** a soft yellow light follows the mouse (`src/components/CursorGlow.tsx`, style `body::before` in `globals.css`). Delete `<CursorGlow />` from `src/app/(store)/layout.tsx` to turn it off. Phones do not get it.
- **Futuristic details:** corner brackets and `//` labels (`.hud`, `.eyebrow` in `globals.css`), glowing buttons, and cards that rise in as the page loads.
- **Tilting cards:** product cards and the product photo lean towards the mouse (`src/components/Tilt.tsx`). Phones get no tilt. Lower the `max` number to tilt less.

Fonts are loaded in `src/app/layout.tsx` (the Google Fonts link) and named at the top of `globals.css` (`--font-display`, `--font-body`).

## Changing the words on the home page

Open `src/app/(store)/page.tsx`. The headline, intro text and the three boxes at the bottom are plain text inside the file. Edit, save, done.
The announcement bar at the very top is in `src/components/StoreHeader.tsx`. The footer is `src/components/StoreFooter.tsx`.

## Adding your own logo

The logo is text plus a small dot, defined in `StoreHeader.tsx` (look for `className="logo"`). To use an image instead:
put `logo.png` in the `public` folder and replace the contents of that link with `<img src="/logo.png" alt="Your store" height="32" />`.

## Adding a new page (for example "About")

1. Create the folder `src/app/(store)/about/`.
2. Inside it, create `page.tsx`:

   ```tsx
   export default function About() {
     return (
       <main className="page"><div className="wrap">
         <h1>About us</h1>
         <p>Write your story here.</p>
       </div></main>
     );
   }
   ```
3. Visit <http://localhost:3000/about>. Add a link to it in `StoreFooter.tsx`.

## Product photos

Uploaded photos are saved in `data/uploads/` and shown at `/uploads/...`. They are kept next to your database, so when you back up or move the shop, copy the whole `data` folder.
