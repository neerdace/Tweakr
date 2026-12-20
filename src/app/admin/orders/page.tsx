import type { Metadata } from "next";
import Link from "next/link";
import { ORDER_STATUSES } from "@/lib/constants";
import { listOrders } from "@/lib/data";
import { dateTimeLabel, priceLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Orders" };

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const sp = await searchParams;
  const status = (ORDER_STATUSES as readonly string[]).includes(sp.status ?? "") ? sp.status : undefined;
  const { rows, total, pages, page } = await listOrders(status, parseInt(sp.page ?? "1", 10) || 1);
  const href = (p: number) => `/admin/orders?${new URLSearchParams({ ...(status ? { status } : {}), page: String(p) })}`;
  return (
    <>
      <h1>Orders</h1>
      <p className="lead">{total} {total === 1 ? "order" : "orders"}{status ? ` with status "${status}"` : ""}. Open an order to refund it (switches the downloads off).</p>
      <div className="achips">
        <Link className="achip" href="/admin/orders" aria-current={!status}>All</Link>
        {ORDER_STATUSES.map((s) => <Link key={s} className="achip" href={`/admin/orders?status=${s}`} aria-current={status === s}>{s}</Link>)}
      </div>
      {rows.length ? (
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Order</th><th>Customer</th><th>Payment</th><th>Status</th><th className="num">Total</th></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`}>{o.number}</Link><div className="hint">{dateTimeLabel(o.createdAt)}</div></td><td>{o.name}<div className="hint">{o.email}</div></td><td>{o.paymentMethod === "DEMO" ? "Demo (none taken)" : o.paymentMethod}</td><td><span className={`status ${o.status}`}>{o.status}</span></td><td className="num">{priceLabel(o.totalCents)}</td></tr>
            ))}
          </tbody>
        </table></div>
      ) : <div className="empty">No orders here yet.</div>}
      {pages > 1 ? (
        <nav className="pager" aria-label="Pages">
          {page > 1 ? <Link href={href(page - 1)}>Previous</Link> : <span>Previous</span>}<span>Page {page} of {pages}</span>{page < pages ? <Link href={href(page + 1)}>Next</Link> : <span>Next</span>}
        </nav>
      ) : null}
    </>
  );
}
