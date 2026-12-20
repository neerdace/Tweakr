import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addToCart } from "@/app/actions/cart";
import ProductCard from "@/components/ProductCard";
import ProductImage from "@/components/ProductImage";
import ProductMedia from "@/components/ProductMedia";
import Tilt from "@/components/Tilt";
import { getProductBySlug, isBuyable, relatedProducts } from "@/lib/data";
import { fileSizeLabel, money, priceLabel } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  return p ? { title: p.name, description: p.description.slice(0, 160) } : { title: "Not found" };
}

export default async function ProductPage({ params }: Props) {
  const p = await getProductBySlug((await params).slug);
  if (!p) notFound();
  const sale = p.compareAtCents != null && p.compareAtCents > p.priceCents;
  const related = await relatedProducts(p);
  const ext = p.fileLabel?.split(".").pop()?.toUpperCase();

  return (
    <main className="page"><div className="wrap">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/shop">Assets</Link> / {p.categoryName ? <><Link href={`/shop?cat=${p.categorySlug}`}>{p.categoryName}</Link> / </> : null}<span>{p.name}</span>
      </nav>
      <div className="detail" style={{ marginTop: 18 }}>
        <ProductMedia kind={p.categorySlug ?? ""} hasImage={!!p.image}><Tilt max={6}><div className="pimg"><ProductImage p={p} /></div></Tilt></ProductMedia>
        <div>
          {p.categoryName ? <p className="eyebrow">{p.categoryName}</p> : null}
          <h1>{p.name}</h1>
          <div className="price big-price">{priceLabel(p.priceCents)}{sale ? <s>{money(p.compareAtCents!)}</s> : null} {sale ? <span className="badge sale" style={{ marginLeft: 10 }}>SALE</span> : null}</div>
          <p className="muted" style={{ whiteSpace: "pre-line", maxWidth: "56ch" }}>{p.description}</p>

          {isBuyable(p) ? (
            <form action={addToCart.bind(null, p.id)} className="buybox">
              <button className="btn primary" type="submit">{p.priceCents === 0 ? "Get it free" : "Add to cart"}</button>
              <Link className="btn" href="/cart">View cart</Link>
            </form>
          ) : (
            <div className="buybox"><span className="badge out">NOT AVAILABLE</span></div>
          )}

          <dl className="facts">
            {p.format ? <><dt>You get</dt><dd>{p.format}</dd></> : null}
            {p.software ? <><dt>Works with</dt><dd>{p.software}</dd></> : null}
            {p.fileName ? <><dt>Download</dt><dd>{ext} file, {fileSizeLabel(p.fileSize)}</dd></> : null}
            <dt>Delivery</dt><dd>Instant download after checkout</dd>
            <dt>SKU</dt><dd className="mono">{p.sku}</dd>
          </dl>
        </div>
      </div>

      {related.length ? (
        <>
          <h2 className="sub" style={{ marginTop: 56 }}>More in {p.categoryName}</h2>
          <div className="grid">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </>
      ) : null}
    </div></main>
  );
}
