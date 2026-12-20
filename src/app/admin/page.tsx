import Link from "next/link";
import { dashboardStats } from "@/lib/data";
import { dateTimeLabel, priceLabel } from "@/lib/format";

export default async function Dashboard() {
  const s = await dashboardStats();
  return (
    <>
      <div className="atop"><div><h1>Dashboard</h1><p className="lead">A quick look at your store.</p></div><Link className="btn primary" href="/admin/products/new">Add an asset</Link></div>
      <div className="stats">
        <div className="stat"><span>Revenue (not refunded)</span><b>{priceLabel(s.revenue)}</b></div>
        <div className="stat"><span>Orders</span><b>{s.orders}</b></div>
        <div className="stat"><span>Refunded orders</span><b>{s.refunded}</b></div>
        <div className="stat"><span>Assets in store</span><b>{s.active}<small style={{ fontSize: 15, color: "var(--muted)" }}> / {s.products}</small></b></div>
      </div>

      {s.missingFile.length ? (
        <div className="alert err" role="alert" style={{ marginBottom: 18 }}>
          These visible assets have no file, so nobody can buy them: {s.missingFile.map((p, i) => <span key={p.id}>{i ? ", " : ""}<Link href={`/admin/products/${p.id}`} style={{ textDecoration: "underline" }}>{p.name}</Link></span>)}.
        </div>
      ) : null}

      <div className="two" style={{ gridTemplateColumns: "1.4fr 1fr" }}>
        <div>
          <h2 className="sub" style={{ marginTop: 0 }}>Recent orders</h2>
          {s.recent.length ? (
            <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Status</th><th className="num">Total</th></tr></thead><tbody>
              {s.recent.map((o) => (
                <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`}>{o.number}</Link><div className="hint">{dateTimeLabel(o.createdAt)}</div></td><td>{o.name}</td><td><span className={`status ${o.status}`}>{o.status}</span></td><td className="num">{priceLabel(o.totalCents)}</td></tr>
              ))}
            </tbody></table></div>
          ) : <div className="empty">No orders yet. They will show up here.</div>}
        </div>
        <div>
          <h2 className="sub" style={{ marginTop: 0 }}>Best sellers</h2>
          {s.topSellers.length ? (
            <div className="stack">
              {s.topSellers.map((p) => (
                <Link key={p.id} href={`/admin/products/${p.id}`} className="list-row" style={{ textDecoration: "none" }}><span>{p.name}</span><span className="badge good">{p.sales} {p.sales === 1 ? "sale" : "sales"}</span></Link>
              ))}
            </div>
          ) : <div className="empty">Sales will be ranked here.</div>}
        </div>
      </div>
    </>
  );
}
