import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { getUser } from "@/lib/auth";
import { getCart } from "@/lib/cart";
import { STORE_NAME } from "@/lib/store";

export default async function StoreHeader() {
  const [user, cart] = await Promise.all([getUser(), getCart()]);
  const count = cart.length;
  return (
    <>
      <div className="announce">Instant download after checkout. Re-download from your order page any time.</div>
      <header className="site-head">
        <div className="wrap">
          <Link className="logo" href="/" aria-label={`${STORE_NAME} home`}><i />{STORE_NAME}</Link>
          <nav className="nav" aria-label="Main">
            <Link href="/shop">Shop</Link>
            <Link href="/shop?sort=newest">New in</Link>
            <Link href="/#categories">Categories</Link>
          </nav>
          <form className="search" action="/shop" method="get" role="search">
            <input className="input" type="search" name="q" placeholder="Search LUTs, presets, overlays" aria-label="Search assets" />
          </form>
          <div className="head-end">
            {user ? (
              <>
                {user.role === "admin" ? <Link className="btn small hide-sm" href="/admin">Admin</Link> : null}
                <Link className="btn small hide-sm" href="/account">Account</Link>
              </>
            ) : (
              <Link className="btn small hide-sm" href="/login">Log in</Link>
            )}
            <Link className="btn small primary cart-btn" href="/cart">Cart <span className="count">{count}</span></Link>
            <details className="mobile-menu">
              <summary className="btn small" aria-label="Menu">Menu</summary>
              <div className="panel">
                <Link href="/shop">Shop</Link>
                <Link href="/#categories">Categories</Link>
                {user ? (
                  <>
                    {user.role === "admin" ? <Link href="/admin">Admin panel</Link> : null}
                    <Link href="/account">Account</Link>
                    <form action={logout}><button type="submit">Log out</button></form>
                  </>
                ) : (
                  <>
                    <Link href="/login">Log in</Link>
                    <Link href="/register">Create account</Link>
                  </>
                )}
              </div>
            </details>
          </div>
        </div>
      </header>
    </>
  );
}
