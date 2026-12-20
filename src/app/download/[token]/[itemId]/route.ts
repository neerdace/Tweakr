import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { ASSET_TYPES, assetRedirectUrl, openAsset } from "@/lib/uploads";

export const dynamic = "force-dynamic";

/**
 * Sends a purchased file. The buyer needs the secret order link (token), the item must belong to that order,
 * and the order must not be refunded. Files live outside /public, so there is no other way to reach them.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ token: string; itemId: string }> }) {
  const { token, itemId } = await ctx.params;
  const row = await db
    .select({ status: schema.orders.status, fileName: schema.products.fileName, fileLabel: schema.products.fileLabel, size: schema.products.fileSize })
    .from(schema.orderItems)
    .innerJoin(schema.orders, eq(schema.orders.id, schema.orderItems.orderId))
    .innerJoin(schema.products, eq(schema.products.id, schema.orderItems.productId))
    .where(and(eq(schema.orders.token, token), eq(schema.orderItems.id, Number(itemId) || 0)))
    .get();
  if (!row || !row.fileName || !/^[a-f0-9]{32}\.[a-z0-9]{1,10}$/.test(row.fileName)) return new NextResponse("Not found", { status: 404 });
  if (row.status !== "completed") return new NextResponse("This order was refunded, so the download is switched off.", { status: 403 });

  // S3-compatible storage: send the buyer to a short-lived link (downloads cost the shop no bandwidth).
  const redirectTo = await assetRedirectUrl(row.fileName, row.fileLabel || row.fileName);
  if (redirectTo) return NextResponse.redirect(redirectTo, { status: 302, headers: { "Cache-Control": "private, no-store" } });

  const opened = await openAsset(row.fileName);
  if (!opened) return new NextResponse("The file is missing on the server. Contact the shop.", { status: 404 });
  const ext = row.fileName.split(".").pop()!;
  const label = (row.fileLabel || row.fileName).replace(/["\r\n]/g, "");
  return new NextResponse(opened.stream, {
    headers: {
      "Content-Type": ASSET_TYPES[ext] ?? "application/octet-stream",
      ...(opened.size != null ? { "Content-Length": String(opened.size) } : {}),
      "Content-Disposition": `attachment; filename="${label}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
