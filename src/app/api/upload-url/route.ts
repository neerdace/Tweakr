import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { s3Enabled, s3UploadUrl } from "@/lib/s3";
import { ASSET_NAME, ASSET_TYPES } from "@/lib/uploads";

export const dynamic = "force-dynamic";

/**
 * Gives the admin's browser a 15-minute link to upload ONE asset file straight to the bucket
 * (a normal form post is limited to about 4.5 MB on Vercel). Only admins, only our own file-name shape and allowed types.
 */
export async function POST(req: Request) {
  if (!s3Enabled()) return NextResponse.json({ error: "S3 storage is not set up." }, { status: 400 });
  const user = await getUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  const { name } = (await req.json().catch(() => ({}))) as { name?: string };
  const ext = (name?.split(".").pop() ?? "").toLowerCase();
  if (!name || !ASSET_NAME.test(name) || !ASSET_TYPES[ext]) return NextResponse.json({ error: "File type not allowed." }, { status: 400 });
  const type = ASSET_TYPES[ext];
  return NextResponse.json({ url: await s3UploadUrl(`assets/${name}`, type), type });
}
