import type { Metadata } from "next";
import Link from "next/link";
import { deleteProduct, toggleProduct } from "@/app/actions/admin";
import ConfirmButton from "@/components/ConfirmButton";
import ProductImage from "@/components/ProductImage";
import { listProducts } from "@/lib/data";
import { fileSizeLabel, priceLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Products" };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; saved?: string; deleted?: string; err?: string }> }) {
  const sp = await searchParams;
  const q = sp.q ?? "";
  const { rows, total, pages, page } = await listProducts({ q, page: parseInt(sp.page ?? "1", 10) || 1, includeInactive: true, pageSize: 15 });
  const href = (p: number) => `/admin/products?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <>
      <div className="atop"><div><h1>Products</h1><p className="lead">{total} {total === 1 ? "product" : "products"}. Hidden products stay here but do not appear in the shop.</p></div><Link className="btn primary" href="/admin/products/new">Add a product</Link></div>
      {sp.saved ? <div className="alert ok" role="status" style={{ marginBottom: 14 }}>Saved &quot;{sp.saved}&quot;.</div> : null}
      {sp.err ? <div className="alert err" role="alert" style={{ marginBottom: 14 }}>{sp.err}</div> : null}
      {sp.deleted ? <div className="alert ok" role="status" style={{ marginBottom: 14 }}>Product deleted.</div> : null}
      <form action="/admin/products" method="get" style={{ display: "flex", gap: 8, marginBottom: 14, maxWidth: 420 }}>
        <input className="input" type="search" name="q" defaultValue={q} placeholder="Search by name, SKU, software or category" aria-label="Search products" />
        <button className="btn" type="submit">Search</button>
      </form>
      {rows.length ? (
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th></th><th>Product</th><th>Category</th><th className="num">Price</th><th>File</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td><div className="thumb-s"><ProductImage p={p} /></div></td>
                <td><Link href={`/admin/products/${p.id}`}>{p.name}</Link><div className="hint mono">{p.sku}</div></td>
                <td>{p.categoryName ?? <span className="muted">None</span>}</td>
                <td className="num">{priceLabel(p.priceCents)}</td>
                <td>{p.fileName ? <span className="hint">{p.fileLabel} · {fileSizeLabel(p.fileSize)}</span> : <span className="badge bad">NO FILE</span>}</td>
                <td><span className={`badge ${p.active ? "good" : ""}`}>{p.active ? "Visible" : "Hidden"}</span></td>
                <td><div className="actions">
                  <Link href={`/admin/products/${p.id}`}>Edit</Link>
                  <form action={toggleProduct.bind(null, p.id)}><button className="btn-link" type="submit">{p.active ? "Hide" : "Show"}</button></form>
                  <form action={deleteProduct.bind(null, p.id)}><ConfirmButton className="btn-link danger" message={`Delete "${p.name}"? Only assets nobody has bought can be deleted.`}>Delete</ConfirmButton></form>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      ) : <div className="empty">No products found.</div>}
      {pages > 1 ? (
        <nav className="pager" aria-label="Pages">
          {page > 1 ? <Link href={href(page - 1)}>Previous</Link> : <span>Previous</span>}<span>Page {page} of {pages}</span>{page < pages ? <Link href={href(page + 1)}>Next</Link> : <span>Next</span>}
        </nav>
      ) : null}
    </>
  );
}
