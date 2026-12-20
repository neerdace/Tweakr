import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { openImage, uploadDir } from "@/lib/uploads";
import { s3Enabled } from "@/lib/s3";

export const dynamic = "force-dynamic";
const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const HEADERS = (type: string) => ({ "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" });

// Product photos live in UPLOAD_DIR (or in the private bucket when S3 is set up), not in /public,
// so they survive rebuilds and are served the moment they are uploaded.
export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  const m = /^[a-f0-9]{24}\.(jpg|png|webp)$/.exec(name);
  if (!m) return new NextResponse("Not found", { status: 404 });
  if (s3Enabled()) {
    const img = await openImage(name);
    return img ? new NextResponse(img.stream, { headers: HEADERS(TYPES[m[1]]) }) : new NextResponse("Not found", { status: 404 });
  }
  const file = path.join(uploadDir(), name);
  if (!fs.existsSync(file)) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(fs.readFileSync(file), { headers: HEADERS(TYPES[m[1]]) });
}
