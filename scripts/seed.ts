import "./env";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { db, schema } from "../src/db";
import { put } from "@vercel/blob";
import { s3Enabled, s3Put } from "../src/lib/s3";
import { slugify } from "../src/lib/slug";

const useBlob = !!process.env.BLOB_READ_WRITE_TOKEN;
// SEED_SAMPLES=no creates only the admin account and the categories (use this for a real shop).
const withSamples = (process.env.SEED_SAMPLES ?? "yes").toLowerCase() !== "no";


const CATS: [string, string][] = [
  ["LUTs & Color", "luts"],
  ["Presets", "presets"],
  ["Overlays & Transitions", "overlays"],
  ["Sound & Music", "sound"],
  ["Templates", "templates"],
];

// [name, category slug, price, compareAt, featured, "what is inside", "works with", description]
const P: [string, string, number, number | null, boolean, string, string, string][] = [
  ["Golden Hour LUT Pack", "luts", 24, 32, true, "24 .cube LUTs", "Premiere Pro, DaVinci Resolve, Final Cut", "Warm, soft-contrast grades for sunrise and sunset footage. Includes Rec.709 and Log versions, plus a quick install guide."],
  ["Teal & Amber Cinema LUTs", "luts", 29, null, true, "18 .cube LUTs", "Premiere Pro, DaVinci Resolve", "The classic blockbuster split: cool shadows, warm skin. Built for S-Log3, V-Log and standard Rec.709 clips."],
  ["Clean Skin Portrait LUTs", "luts", 19, null, false, "12 .cube LUTs", "DaVinci Resolve, Premiere Pro, Final Cut", "Gentle grades that keep skin tones natural. Made for interviews, vlogs and wedding films."],
  ["Moody Travel Lightroom Presets", "presets", 22, 30, true, "20 .xmp presets (desktop + mobile)", "Lightroom, Lightroom Mobile, Camera Raw", "Deep greens, rich shadows and a film-like finish for travel and street photos. One-tap install on desktop and mobile."],
  ["Bright & Airy Wedding Presets", "presets", 26, null, false, "15 .xmp presets", "Lightroom, Camera Raw", "Light, creamy tones for ceremonies and portraits. Includes before and after examples and tips for white balance."],
  ["Film Grain & Halation Pack", "presets", 15, null, false, "30 grain and halation overlays, 4K", "Premiere Pro, After Effects, DaVinci Resolve", "Real 35mm and 16mm grain scans plus red halation glows, ready to drop on top of your timeline."],
  ["Light Leaks Collection", "overlays", 18, 25, true, "40 light leak clips, 4K MP4", "Any editor that supports overlays", "Warm, organic leaks shot on a real lens. Set the blend mode to Screen and they are ready to use."],
  ["Smooth Zoom Transitions", "overlays", 21, null, true, "30 transition presets", "Premiere Pro, After Effects", "Whip pans, zooms and spins with motion blur. Drag onto the cut and it works. No plugins needed."],
  ["Glitch & VHS Overlays", "overlays", 12, null, false, "25 overlay clips, 1080p MP4", "Any editor that supports overlays", "Retro tracking lines, RGB splits and tape noise for music videos and intros."],
  ["Cinematic Whoosh SFX Pack", "sound", 17, null, true, "120 sound effects, 48 kHz WAV", "Any editor", "Whooshes, risers, hits and impacts, loudness-matched and named by type so they are easy to find."],
  ["Everyday Foley Library", "sound", 27, 35, false, "300 foley sounds, 48 kHz WAV", "Any editor", "Footsteps, cloth, doors, keys and room tones recorded in a quiet studio for natural-sounding edits."],
  ["Lo-fi Background Music Pack", "sound", 14, null, false, "10 loopable tracks, MP3 + WAV", "Any editor", "Relaxed beats for vlogs and tutorials. Royalty-free for your own videos. Licence text is included."],
  ["Minimal Title Pack", "templates", 25, null, true, "40 .mogrt titles, 4K", "Premiere Pro", "Clean lower thirds, titles and call-outs you can edit right in the Essential Graphics panel."],
  ["YouTube Intro & Outro Kit", "templates", 19, 24, false, "6 .mogrt templates + 2 PSD thumbnails", "Premiere Pro, Photoshop", "Subscribe buttons, end screens and matching thumbnail files in one editable kit."],
];

/* ---- Sample files: real, small files so the whole buy-and-download flow works out of the box. ---- */

function crc32(buf: Buffer): number {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

/** A minimal ZIP writer (no compression) so the sample downloads open in any unzip tool. */
function makeZip(files: { name: string; data: Buffer }[]): Buffer {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name);
    const crc = crc32(f.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(f.data.length, 18); local.writeUInt32LE(f.data.length, 22); local.writeUInt16LE(name.length, 26);
    parts.push(local, name, f.data);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(f.data.length, 20); c.writeUInt32LE(f.data.length, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(offset, 42);
    central.push(c, name);
    offset += 30 + name.length + f.data.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, cd, end]);
}

/** A genuine 17-point .cube LUT with a warm grade, usable in any editor that loads LUTs. */
function makeCube(title: string): Buffer {
  const n = 17;
  const lines = [`TITLE "${title}"`, `LUT_3D_SIZE ${n}`, "DOMAIN_MIN 0 0 0", "DOMAIN_MAX 1 1 1"];
  for (let b = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++) {
    const rr = Math.min(1, (r / (n - 1)) * 1.06 + 0.01), gg = g / (n - 1), bb = (b / (n - 1)) * 0.92;
    lines.push(`${rr.toFixed(6)} ${gg.toFixed(6)} ${bb.toFixed(6)}`);
  }
  return Buffer.from(lines.join("\n") + "\n");
}

const assetDir = path.resolve(process.cwd(), process.env.ASSET_DIR ?? "./data/assets");
if (!useBlob && !s3Enabled()) fs.mkdirSync(assetDir, { recursive: true });

async function sampleFile(name: string, slug: string, cat: string, what: string) {
  const readme = `${name}\n${"=".repeat(name.length)}\n\nThis is a SAMPLE file created by the setup script so you can try the download flow.\nIt stands in for: ${what}.\n\nTo sell the real thing, open the admin panel, edit this product and upload your own file.\n`;
  const files: { name: string; data: Buffer }[] = [{ name: "README.txt", data: Buffer.from(readme) }];
  if (cat === "luts") files.push({ name: `${slug}.cube`, data: makeCube(name) });
  const data = makeZip(files);
  const fileName = `${crypto.randomBytes(16).toString("hex")}.zip`;
  if (s3Enabled()) await s3Put(`assets/${fileName}`, data, "application/zip");
  else if (useBlob) await put(`assets/${fileName}`, data, { access: "private", contentType: "application/zip", addRandomSuffix: false });
  else fs.writeFileSync(path.join(assetDir, fileName), data);
  return { fileName, fileLabel: `${slug}.zip`, fileSize: data.length };
}

async function main() {
  const existing = (await db.select({ n: sql<number>`count(*)` }).from(schema.users).get())?.n ?? 0;
  if (existing > 0) {
    console.log(`Seed skipped: the database already has ${existing} user(s). Run \`npm run db:reset\` first for a clean start (local database only).`);
    return;
  }
  // Sample files are made first (they may upload to Blob), then everything goes into the database in one transaction.
  const files = withSamples ? await Promise.all(P.map(([name, cat, , , , format], i) => sampleFile(name, slugify(name), cat, format))) : [];
  await db.transaction(async (tx) => {
  await tx.insert(schema.users)
    .values({
      email: (process.env.ADMIN_EMAIL || "admin@shop.local").toLowerCase(),
      name: "Shop Admin",
      passwordHash: bcrypt.hashSync(process.env.ADMIN_PASSWORD || "admin12345", 10),
      role: "admin",
    })
    .run();
  if (withSamples) await tx.insert(schema.users)
    .values({ email: "customer@shop.local", name: "Sample Customer", passwordHash: bcrypt.hashSync("customer12345", 10), role: "customer" })
    .run();

  const ids = new Map<string, number>();
  for (const [name, slug] of CATS) {
    const r = await tx.insert(schema.categories).values({ name, slug }).returning({ id: schema.categories.id }).get();
    ids.set(slug, r.id);
  }
  if (!withSamples) return;
  for (const [i, [name, cat, price, cmp, featured, format, software, description]] of P.entries()) {
    const file = files[i];
    await tx.insert(schema.products)
      .values({
        slug: slugify(name),
        name,
        description,
        priceCents: price * 100,
        compareAtCents: cmp ? cmp * 100 : null,
        sku: `${cat.slice(0, 3).toUpperCase()}-${String(1001 + i)}`,
        format,
        software,
        ...file,
        categoryId: ids.get(cat)!,
        featured,
        createdAt: new Date(Date.now() - (P.length - i) * 86400_000),
      })
      .run();
  }
  });
  console.log(withSamples ? `Seeded ${P.length} products in ${CATS.length} categories.` : `Created the admin account and ${CATS.length} categories (no sample products).`);
  console.log(`Admin login:    ${(process.env.ADMIN_EMAIL || "admin@shop.local").toLowerCase()} / ${process.env.ADMIN_PASSWORD || "admin12345"}`);
  if (withSamples) console.log("Customer login: customer@shop.local / customer12345");
}
main().catch((e) => { console.error(e); process.exit(1); });

