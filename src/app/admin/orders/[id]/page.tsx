import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateOrderStatus } from "@/app/actions/admin";
import { ORDER_STATUSES } from "@/lib/constants";
import { getOrderById } from "@/lib/data";
import { dateTimeLabel, priceLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Order" };

export default async function AdminOrder({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ updated?: string; error?: string }> }) {
  const o = await getOrderById(Number((await params).id));
  if (!o) notFound();
  const sp = await searchParams;
  return (
    <>
      <p className="hint"><Link href="/admin/orders">Orders</Link> / {o.number}</p>
      <div className="atop" style={{ marginTop: 8 }}><div><h1>{o.number}</h1><p className="lead">Placed {dateTimeLabel(o.createdAt)} &middot; payment: {o.paymentMethod === "DEMO" ? "demo checkout, no money taken" : o.paymentMethod}</p></div><span className={`status ${o.status}`}>{o.status}</span></div>
      {sp.updated ? <div className="alert ok" role="status" style={{ marginBottom: 14 }}>Status updated.</div> : null}
      {sp.error ? <div className="alert err" role="alert" style={{ marginBottom: 14 }}>{sp.error}</div> : null}

      <div className="two" style={{ gridTemplateColumns: "1.4fr 1fr" }}>
        <div className="stack">
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>Asset</th><th>SKU</th><th className="num">Price</th></tr></thead>
            <tbody>{o.items.map((i) => (<tr key={i.id}><td>{i.name}</td><td className="mono">{i.sku}</td><td className="num">{priceLabel(i.unitPriceCents)}</td></tr>))}</tbody>
          </table></div>
          <div className="box"><div className="sum total"><span>Total</span><span>{priceLabel(o.totalCents)}</span></div></div>
        </div>
        <div className="stack">
          <div className="box">
            <h2>Update status</h2>
            <form action={updateOrderStatus.bind(null, o.id)} className="stack" style={{ gap: 10 }}>
              <select className="input" name="status" defaultValue={o.status} aria-label="Order status">
                {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <button className="btn primary" type="submit">Update status</button>
            </form>
            <p className="hint"><b>refunded</b> switches this customer&apos;s downloads off. <b>completed</b> switches them back on. Return the money in your payment provider: this page does not move money.</p>
          </div>
          <div className="box">
            <h2>Customer</h2>
            <p>{o.name}<br />{o.email}</p>
            <Link className="btn small" href={`/order/${o.token}`} target="_blank">Customer&apos;s download page</Link>
          </div>
        </div>
      </div>
    </>
  );
}
