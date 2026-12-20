import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderByToken } from "@/lib/data";
import { dateTimeLabel, fileSizeLabel, priceLabel } from "@/lib/format";
import { db, schema } from "@/db";
import { inArray } from "drizzle-orm";

export const metadata: Metadata = { title: "Your downloads", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const token = (await params).token;
  const o = await getOrderByToken(token);
  if (!o) notFound();
  const ids = o.items.map((i) => i.productId).filter((x): x is number => x != null);
  const files = ids.length ? await db.select({ id: schema.products.id, label: schema.products.fileLabel, size: schema.products.fileSize }).from(schema.products).where(inArray(schema.products.id, ids)).all() : [];
  const refunded = o.status === "refunded";
  return (
    <main className="page"><div className="wrap">
      <p className="eyebrow">Order {o.number}</p>
      <h1>{refunded ? "This order was refunded" : "Thank you. Your downloads are ready"}</h1>
      <p className="muted" style={{ marginBottom: 20 }}>Placed {dateTimeLabel(o.createdAt)}. Save this page: it is your link to download again whenever you need.</p>
      {refunded ? <div className="alert err" role="alert" style={{ marginBottom: 16 }}>Downloads for this order are switched off.</div> : null}
      <div className="box">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}><h2>Files</h2><span className={`status ${o.status}`}>{o.status}</span></div>
        {o.items.map((i) => {
          const f = files.find((x) => x.id === i.productId);
          return (
            <div className="list-row" key={i.id} style={{ marginTop: 8 }}>
              <div><b>{i.name}</b><div className="hint">{f?.label ? `${f.label} · ${fileSizeLabel(f.size)}` : "File no longer available"} · {priceLabel(i.unitPriceCents)}</div></div>
              {!refunded && f ? <a className="btn small primary" href={`/download/${token}/${i.id}`}>Download</a> : null}
            </div>
          );
        })}
        <div className="sum total"><span>Total</span><span>{priceLabel(o.totalCents)}</span></div>
        <p className="hint">Sent to {o.email}. <Link href="/shop" style={{ textDecoration: "underline" }}>Browse more assets</Link></p>
      </div>
    </div></main>
  );
}
