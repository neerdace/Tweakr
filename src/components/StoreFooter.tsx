import Link from "next/link";
import { allCategories } from "@/lib/data";
import { STORE_NAME } from "@/lib/store";

export default async function StoreFooter() {
  const cats = (await allCategories()).slice(0, 6);
  return (
    <footer className="site-foot">
      <div className="wrap">
        <div>
          <Link className="logo" href="/" style={{ color: "var(--ink)", marginBottom: 10 }}><i />{STORE_NAME}</Link>
          <p style={{ maxWidth: "32ch" }}>Assets for video editors and photographers. LUTs, presets, overlays, sound and templates, downloaded instantly.</p>
        </div>
        <div className="cols">
          <div><b>Shop</b>{cats.map((c) => <Link key={c.id} href={`/shop?cat=${c.slug}`}>{c.name}</Link>)}</div>
          <div><b>Account</b><Link href="/login">Log in</Link><Link href="/register">Create account</Link><Link href="/account">Your downloads</Link><Link href="/cart">Cart</Link></div>
        </div>
      </div>
    </footer>
  );
}
