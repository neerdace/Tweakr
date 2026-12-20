import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductForm from "@/components/ProductForm";
import { allCategories, getProductById } from "@/lib/data";
import { directMode } from "@/lib/uploads";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const p = await getProductById(Number((await params).id));
  if (!p) notFound();
  const external = p.image && !p.image.startsWith("/uploads/") ? p.image : "";
  return (
    <>
      <p className="hint"><Link href="/admin/products">Products</Link> / Edit</p>
      <h1 style={{ marginTop: 8 }}>{p.name}</h1>
      <p className="lead">Change anything and press <b>Save changes</b>. {p.active ? <Link href={`/product/${p.slug}`} target="_blank" style={{ textDecoration: "underline" }}>View in shop</Link> : "This product is hidden from the shop."}</p>
      <ProductForm
        direct={directMode()}
        categories={(await allCategories()).map((c) => ({ id: c.id, name: c.name }))}
        initial={{
          id: p.id, name: p.name, description: p.description, price: (p.priceCents / 100).toFixed(2),
          compareAt: p.compareAtCents ? (p.compareAtCents / 100).toFixed(2) : "", sku: p.sku, format: p.format, software: p.software, fileLabel: p.fileLabel, fileSize: p.fileSize,
          categoryId: p.categoryId ? String(p.categoryId) : "", imageUrl: external, image: p.image, featured: p.featured, active: p.active,
        }}
      />
    </>
  );
}
