import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * S3-compatible storage: Cloudflare R2 (10 GB free), Backblaze B2 (10 GB free), Tigris (5 GB free), Supabase Storage and others.
 * Turned on by setting S3_BUCKET. The bucket stays private: photos are served through the shop, downloads through a short-lived link.
 */
export const s3Enabled = () => !!process.env.S3_BUCKET && !!process.env.S3_ACCESS_KEY_ID && !!process.env.S3_SECRET_ACCESS_KEY;

let client: S3Client | null = null;
const c = () =>
  (client ??= new S3Client({
    region: process.env.S3_REGION || "auto",
    endpoint: process.env.S3_ENDPOINT || undefined,
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID!, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY! },
    forcePathStyle: process.env.S3_PATH_STYLE === "true",
    // R2 and B2 reject the optional checksums newer SDK versions add by default.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  }));
const Bucket = () => process.env.S3_BUCKET!;

export const s3Put = (Key: string, Body: Buffer | Uint8Array, ContentType: string) => c().send(new PutObjectCommand({ Bucket: Bucket(), Key, Body, ContentType }));
export const s3Delete = (Key: string) => c().send(new DeleteObjectCommand({ Bucket: Bucket(), Key }));
export async function s3Size(Key: string): Promise<number | null> {
  try {
    return (await c().send(new HeadObjectCommand({ Bucket: Bucket(), Key }))).ContentLength ?? 0;
  } catch {
    return null;
  }
}
export async function s3Get(Key: string): Promise<{ stream: ReadableStream; size: number | null } | null> {
  try {
    const r = await c().send(new GetObjectCommand({ Bucket: Bucket(), Key }));
    if (!r.Body) return null;
    return { stream: r.Body.transformToWebStream(), size: r.ContentLength ?? null };
  } catch {
    return null;
  }
}
/** A link the admin's browser uses to upload one file straight to the bucket. */
export const s3UploadUrl = (Key: string, ContentType: string) => getSignedUrl(c(), new PutObjectCommand({ Bucket: Bucket(), Key, ContentType }), { expiresIn: 900 });
/** A link that lets a buyer download one file for the next two minutes. The shop checks the order before it hands this out. */
export const s3DownloadUrl = (Key: string, filename: string) =>
  getSignedUrl(c(), new GetObjectCommand({ Bucket: Bucket(), Key, ResponseContentDisposition: `attachment; filename="${filename.replace(/["\r\n\\]/g, "")}"` }), { expiresIn: 120 });
