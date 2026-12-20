import type { Metadata } from "next";
import Link from "next/link";
import ProductForm, { EMPTY_PRODUCT } from "@/components/ProductForm";
import { allCategories } from "@/lib/data";
import { directMode } from "@/lib/uploads";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProduct() {
  return (
    <>
      <p className="hint"><Link href="/admin/products">Products</Link> / Add product</p>
      <h1 style={{ marginTop: 8 }}>Add an asset</h1>
      <p className="lead">Fill in the form and press <b>Add product</b>. Upload the file buyers will download. It appears in the shop straight away.</p>
      <ProductForm direct={directMode()} initial={EMPTY_PRODUCT} categories={(await allCategories()).map((c) => ({ id: c.id, name: c.name }))} />
    </>
  );
}
