import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page"><div className="wrap">
      <p className="eyebrow">404</p>
      <h1>We could not find that page</h1>
      <p className="muted" style={{ marginBottom: 20 }}>The link may be old, or the product was removed.</p>
      <Link className="btn primary" href="/shop">Back to the shop</Link>
    </div></main>
  );
}
