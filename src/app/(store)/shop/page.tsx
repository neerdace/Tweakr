import type { Metadata } from "next";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { SORTS } from "@/lib/constants";
import { allCategories, listProducts } from "@/lib/data";

export const metadata: Metadata = { title: "Assets" };
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function Shop({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = one(sp.q), cat = one(sp.cat), sort = one(sp.sort) || "newest";
  const { rows, total, pages, page } = await listProducts({ q, cat, sort, page: parseInt(one(sp.page) || "1", 10) || 1 });
  const cats = await allCategories();
  const current = cats.find((c) => c.slug === cat);

  const href = (over: Record<string, string>) => {
    const p = new URLSearchParams();
    const merged: Record<string, string> = { q, cat, sort: sort === "newest" ? "" : sort, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/shop?${s}` : "/shop";
  };

  return (
    <main className="page"><div className="wrap">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / <span>{current ? current.name : "All assets"}</span></nav>
      <h1 style={{ marginTop: 10 }}>{q ? `Results for "${q}"` : current ? current.name : "All products"}</h1>

      <div className="shop">
        <aside className="filters" aria-label="Filters">
          <form action="/shop" method="get" className="stack" style={{ gap: 8 }}>
            {cat ? <input type="hidden" name="cat" value={cat} /> : null}
            <h4>Search and sort</h4>
            <input className="input" type="search" name="q" defaultValue={q} placeholder="Search products" aria-label="Search products" />
            <select className="input" name="sort" defaultValue={sort} aria-label="Sort">
              {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <button className="btn small" type="submit">Apply</button>
          </form>
          <div>
            <h4>Categories</h4>
            <ul>
              <li><Link href={href({ cat: "", page: "" })} aria-current={!cat}>All products</Link></li>
              {cats.map((c) => (
                <li key={c.id}><Link href={href({ cat: c.slug, page: "" })} aria-current={cat === c.slug}>{c.name} <span>{c.count}</span></Link></li>
              ))}
            </ul>
          </div>
        </aside>

        <div>
          <p className="muted" style={{ fontSize: 14, marginBottom: 16 }}>{total} {total === 1 ? "product" : "products"}</p>
          {rows.length ? (
            <div className="grid">{rows.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          ) : (
            <div className="empty">Nothing matches. <Link href="/shop" style={{ textDecoration: "underline" }}>Clear the filters</Link>.</div>
          )}
          {pages > 1 ? (
            <nav className="pager" aria-label="Pages">
              {page > 1 ? <Link href={href({ page: String(page - 1) })}>Previous</Link> : <span>Previous</span>}
              <span>Page {page} of {pages}</span>
              {page < pages ? <Link href={href({ page: String(page + 1) })}>Next</Link> : <span>Next</span>}
            </nav>
          ) : null}
        </div>
      </div>
    </div></main>
  );
}
