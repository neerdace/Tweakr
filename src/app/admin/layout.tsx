import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/actions/auth";
import AdminNav from "@/components/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { STORE_NAME } from "@/lib/store";

export const metadata: Metadata = { title: { default: "Admin", template: `%s | ${STORE_NAME} admin` }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin(); // everyone who is not an admin is sent away here
  return (
    <div className="admin">
      <aside className="side">
        <Link className="brand" href="/admin">{STORE_NAME}</Link>
        <div className="tag">Admin panel</div>
        <AdminNav />
        <div className="sp" />
        <Link href="/" target="_blank">View store</Link>
        <form action={logout}><button className="navlink" type="submit">Log out</button></form>
        <div className="me">{user.email}</div>
      </aside>
      <main className="amain">{children}</main>
    </div>
  );
}
