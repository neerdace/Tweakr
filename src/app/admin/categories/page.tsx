import type { Metadata } from "next";
import { addCategory, deleteCategory, renameCategory } from "@/app/actions/admin";
import ConfirmButton from "@/components/ConfirmButton";
import { allCategories } from "@/lib/data";

export const metadata: Metadata = { title: "Categories" };

export default async function AdminCategories({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const cats = await allCategories();
  return (
    <>
      <h1>Categories</h1>
      <p className="lead">Categories group your products in the shop menu. Deleting one never deletes its products.</p>
      {sp.ok ? <div className="alert ok" role="status" style={{ marginBottom: 14 }}>{sp.ok}</div> : null}
      {sp.err ? <div className="alert err" role="alert" style={{ marginBottom: 14 }}>{sp.err}</div> : null}

      <form action={addCategory} className="box" style={{ maxWidth: 520, marginBottom: 24 }}>
        <h2>Add a category</h2>
        <div style={{ display: "flex", gap: 8 }}><input className="input" name="name" placeholder="Outdoor" required maxLength={40} aria-label="New category name" /><button className="btn primary" type="submit">Add</button></div>
      </form>

      {cats.length ? (
        <div className="tbl-wrap"><table className="tbl" style={{ minWidth: 520 }}>
          <thead><tr><th>Name</th><th className="num">Products</th><th>Actions</th></tr></thead>
          <tbody>
            {cats.map((c) => (
              <tr key={c.id}>
                <td>
                  <form action={renameCategory.bind(null, c.id)} style={{ display: "flex", gap: 8 }}>
                    <input className="input" name="name" defaultValue={c.name} aria-label={`Rename ${c.name}`} style={{ maxWidth: 240 }} />
                    <button className="btn small" type="submit">Rename</button>
                  </form>
                </td>
                <td className="num">{c.total}</td>
                <td><form action={deleteCategory.bind(null, c.id)}><ConfirmButton className="btn-link danger" message={`Delete the "${c.name}" category? Its ${c.total} products will have no category.`}>Delete</ConfirmButton></form></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      ) : <div className="empty">No categories yet. Add your first one above.</div>}
    </>
  );
}
