import Link from "next/link";
import { addToCart } from "@/app/actions/cart";
import { isBuyable, type ProductRow } from "@/lib/data";
import { money, priceLabel } from "@/lib/format";
import ProductImage from "./ProductImage";
import Tilt from "./Tilt";

export default function ProductCard({ p }: { p: ProductRow }) {
  const sale = p.compareAtCents != null && p.compareAtCents > p.priceCents;
  return (
    <Tilt>
    <article className="card">
      <Link className="img" href={`/product/${p.slug}`} aria-label={p.name}>
        <ProductImage p={p} />
        <span className="flags">
          {sale ? <span className="badge sale">SALE</span> : null}
          {p.priceCents === 0 ? <span className="badge good">FREE</span> : null}
        </span>
      </Link>
      <div className="card-body">
        {p.categoryName ? <div className="cat-name">{p.categoryName}</div> : null}
        <h3><Link href={`/product/${p.slug}`}>{p.name}</Link></h3>
        {p.software ? <div className="hint">{p.software}</div> : null}
        <div className="card-foot">
          <div className="price">{priceLabel(p.priceCents)}{sale ? <s>{money(p.compareAtCents!)}</s> : null}</div>
          {isBuyable(p) ? (
            <form action={addToCart.bind(null, p.id)}>
              <button className="btn small" type="submit" aria-label={`Add ${p.name} to cart`}>Add</button>
            </form>
          ) : null}
        </div>
      </div>
    </article>
    </Tilt>
  );
}
