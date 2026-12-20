import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { ASSET_NAME, ASSET_TYPES, MAX_ASSET_BYTES, blobMode } from "@/lib/uploads";

export const dynamic = "force-dynamic";

/**
 * Lets the admin's browser upload a big asset file straight to Vercel Blob (a normal form post
 * is limited to about 4.5 MB on Vercel). Only logged-in admins get a token, only for a file name
 * made of 32 hex characters plus an allowed extension, and never above the size limit.
 */
export async function POST(req: Request) {
  if (!blobMode()) return NextResponse.json({ error: "Blob storage is not set up." }, { status: 400 });
  const user = await getUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  try {
    const body = (await req.json()) as HandleUploadBody;
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        const name = pathname.replace(/^assets\//, "");
        const ext = (name.split(".").pop() ?? "").toLowerCase();
        if (!pathname.startsWith("assets/") || !ASSET_NAME.test(name) || !ASSET_TYPES[ext]) throw new Error("File name or type not allowed.");
        return { maximumSizeInBytes: MAX_ASSET_BYTES, addRandomSuffix: false, allowOverwrite: false };
      },
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Upload failed." }, { status: 400 });
  }
}
