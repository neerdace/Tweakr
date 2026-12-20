import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import { getUser } from "@/lib/auth";
import { ordersForUser } from "@/lib/data";
import { dateLabel, priceLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/account");
  const orders = await ordersForUser(user.id);
  return (
    <main className="page"><div className="wrap">
      <p className="eyebrow">Account</p>
      <h1>Hi, {user.name.split(" ")[0]}</h1>
      <div className="list-row" style={{ marginBottom: 8 }}>
        <div><b>{user.email}</b><div className="hint">{user.role === "admin" ? "Administrator" : "Customer"}</div></div>
        {user.role === "admin" ? <Link className="btn small primary" href="/admin">Open admin panel</Link> : null}
      </div>

      <h2 className="sub">Your downloads</h2>
      {!orders.length ? (
        <div className="empty">Nothing yet. <Link href="/shop" style={{ textDecoration: "underline" }}>Browse assets</Link>.</div>
      ) : (
        <div className="stack">
          {orders.map((o) => (
            <Link key={o.id} href={`/order/${o.token}`} className="list-row" style={{ textDecoration: "none" }}>
              <div><b>{o.number}</b><div className="hint">{dateLabel(o.createdAt)} &middot; {o.items.map((i) => i.name).join(", ")}</div></div>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}><span className={`status ${o.status}`}>{o.status}</span><span className="price">{priceLabel(o.totalCents)}</span></div>
            </Link>
          ))}
        </div>
      )}
      <h2 className="sub">Security</h2>
      <ChangePasswordForm />
    </div></main>
  );
}
