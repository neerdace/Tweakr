import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { del, get, head, put } from "@vercel/blob";
import { s3Delete, s3DownloadUrl, s3Enabled, s3Get, s3Put, s3Size } from "./s3";

/** True on Vercel (or anywhere BLOB_READ_WRITE_TOKEN is set): files go to Vercel Blob instead of the disk. */
export const blobMode = () => !s3Enabled() && !!process.env.BLOB_READ_WRITE_TOKEN;
/** How the admin's browser sends big files: straight to S3-compatible storage, straight to Vercel Blob, or through the form (local disk). */
export const directMode = (): "s3" | "blob" | false => (s3Enabled() ? "s3" : blobMode() ? "blob" : false);

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
export const uploadDir = () => path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? "./data/uploads");

/** Works out the real image type from the first bytes, so a renamed file cannot sneak through. */
function sniff(buf: Buffer): "jpg" | "png" | "webp" | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 12 && buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "webp";
  return null;
}

/** Saves an uploaded product photo and returns its public path, or an error message. */
export async function saveImage(file: File): Promise<{ path: string } | { error: string }> {
  if (file.size > MAX_UPLOAD_BYTES) return { error: "The photo is larger than 2 MB. Resize it and try again." };
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf);
  if (!ext) return { error: "Upload a JPG, PNG or WebP photo." };
  const name = `${crypto.randomBytes(12).toString("hex")}.${ext}`;
  if (s3Enabled()) {
    // Photos are stored in the private bucket and served through /uploads/<name>.
    await s3Put(`images/${name}`, buf, { jpg: "image/jpeg", png: "image/png", webp: "image/webp" }[ext]);
    return { path: `/uploads/${name}` };
  }
  if (blobMode()) {
    // Preview photos are meant to be seen by everyone, so they are public. The address is a random name.
    const b = await put(`images/${name}`, buf, { access: "public", contentType: { jpg: "image/jpeg", png: "image/png", webp: "image/webp" }[ext], addRandomSuffix: false });
    return { path: b.url };
  }
  fs.mkdirSync(uploadDir(), { recursive: true });
  fs.writeFileSync(path.join(uploadDir(), name), buf);
  return { path: `/uploads/${name}` };
}

/* ---------- Downloadable assets (private files) ---------- */

export const MAX_ASSET_BYTES = 100 * 1024 * 1024; // keep in step with serverActions.bodySizeLimit in next.config.mjs
export const assetDir = () => path.resolve(process.cwd(), process.env.ASSET_DIR ?? "./data/assets");

/** Only these file types can be sold. Executables and scripts are deliberately missing. */
export const ASSET_TYPES: Record<string, string> = {
  zip: "application/zip", "7z": "application/x-7z-compressed", rar: "application/vnd.rar",
  cube: "text/plain", "3dl": "text/plain", xmp: "application/xml", lrtemplate: "text/plain", dng: "image/x-adobe-dng",
  mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", wav: "audio/wav", mp3: "audio/mpeg", flac: "audio/flac",
  psd: "image/vnd.adobe.photoshop", mogrt: "application/octet-stream", aep: "application/octet-stream", prproj: "application/octet-stream",
  drp: "application/octet-stream", ttf: "font/ttf", otf: "font/otf", png: "image/png", jpg: "image/jpeg", pdf: "application/pdf",
};

export const ASSET_NAME = /^[a-f0-9]{32}\.[a-z0-9]{1,10}$/;
const cleanLabel = (name: string, ext: string) => name.replace(/[^\w.\- ]+/g, "_").slice(0, 100) || `asset.${ext}`;
const extOf = (name: string) => (name.split(".").pop() ?? "").toLowerCase();
export const assetBlobPath = (fileName: string) => `assets/${fileName}`;

/** Saves a product's downloadable file (used on your computer; on Vercel big files go straight to Blob from the browser). */
export async function saveAsset(file: File): Promise<{ fileName: string; fileLabel: string; fileSize: number } | { error: string }> {
  if (file.size > MAX_ASSET_BYTES) return { error: `The asset file is larger than ${MAX_ASSET_BYTES / 1024 / 1024} MB. Zip it smaller or host it elsewhere.` };
  const ext = extOf(file.name);
  if (!ASSET_TYPES[ext]) return { error: `.${ext || "?"} files cannot be sold here. Allowed: ${Object.keys(ASSET_TYPES).join(", ")}. Zip your files if unsure.` };
  const fileName = `${crypto.randomBytes(16).toString("hex")}.${ext}`;
  if (s3Enabled()) {
    await s3Put(assetBlobPath(fileName), Buffer.from(await file.arrayBuffer()), ASSET_TYPES[ext]);
  } else if (blobMode()) {
    await put(assetBlobPath(fileName), file, { access: "private", contentType: ASSET_TYPES[ext], addRandomSuffix: false });
  } else {
    fs.mkdirSync(assetDir(), { recursive: true });
    fs.writeFileSync(path.join(assetDir(), fileName), Buffer.from(await file.arrayBuffer()));
  }
  return { fileName, fileLabel: cleanLabel(file.name, ext), fileSize: file.size };
}

/** Accepts a file the admin's browser already uploaded straight to storage (S3-compatible or Blob). Checks the name, the type and that the file really is there. */
export async function adoptDirectAsset(fileName: string, label: string, size: number): Promise<{ fileName: string; fileLabel: string; fileSize: number } | { error: string }> {
  const ext = extOf(fileName);
  if (!ASSET_NAME.test(fileName) || !ASSET_TYPES[ext]) return { error: "The uploaded file name was not accepted. Choose the file again." };
  try {
    if (s3Enabled()) {
      const size = await s3Size(assetBlobPath(fileName));
      if (size == null) throw new Error("missing");
      if (size > MAX_ASSET_BYTES) {
        await s3Delete(assetBlobPath(fileName));
        return { error: `The asset file is larger than ${MAX_ASSET_BYTES / 1024 / 1024} MB.` };
      }
      return { fileName, fileLabel: cleanLabel(label, ext), fileSize: size };
    }
    const info = await head(assetBlobPath(fileName));
    return { fileName, fileLabel: cleanLabel(label, ext), fileSize: info.size ?? size };
  } catch {
    return { error: "The file upload did not finish. Choose the file again and wait for 'Uploaded'." };
  }
}

/** Deletes a stored asset. Ignores names that do not look like ours. */
export async function removeAsset(fileName: string | null | undefined) {
  if (!fileName || !ASSET_NAME.test(fileName)) return;
  try {
    if (s3Enabled()) await s3Delete(assetBlobPath(fileName));
    else if (blobMode()) await del(assetBlobPath(fileName));
    else fs.rmSync(path.join(assetDir(), fileName), { force: true });
  } catch {
    /* an already-missing file is fine */
  }
}

/** Opens a stored asset for streaming to a buyer. */
export async function openAsset(fileName: string): Promise<{ stream: ReadableStream; size: number | null } | null> {
  if (!ASSET_NAME.test(fileName)) return null;
  if (s3Enabled()) return s3Get(assetBlobPath(fileName));
  if (blobMode()) {
    const r = await get(assetBlobPath(fileName), { access: "private" });
    if (!r || r.statusCode !== 200) return null;
    return { stream: r.stream, size: r.blob.size };
  }
  const file = path.join(assetDir(), fileName);
  if (!fs.existsSync(file)) return null;
  return { stream: Readable.toWeb(fs.createReadStream(file)) as ReadableStream, size: fs.statSync(file).size };
}

/** On S3-compatible storage, buyers are sent to a short-lived download link so the file never passes through the shop's server. */
export async function assetRedirectUrl(fileName: string, label: string): Promise<string | null> {
  if (!s3Enabled() || !ASSET_NAME.test(fileName)) return null;
  if ((await s3Size(assetBlobPath(fileName))) == null) return null;
  return s3DownloadUrl(assetBlobPath(fileName), label);
}

/** Reads a product photo from the private bucket (S3 mode only). */
export const openImage = (name: string) => s3Get(`images/${name}`);
