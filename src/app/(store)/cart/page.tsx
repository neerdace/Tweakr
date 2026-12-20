import type { Metadata } from "next";
import Link from "next/link";
import { removeFromCart } from "@/app/actions/cart";
import ProductImage from "@/components/ProductImage";
import { cartView } from "@/lib/cartview";
import { fileSizeLabel, priceLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Your cart" };

export default async function CartPage() {
  const { items, total, valid } = await cartView();
  return (
    <main className="page"><div className="wrap">
      <p className="eyebrow">Cart</p>
      <h1>Your cart</h1>
      {!items.length ? (
        <div className="empty">Your cart is empty. <Link href="/shop" style={{ textDecoration: "underline" }}>Browse assets</Link>.</div>
      ) : (
        <div className="two">
          <div className="lines">
            {items.map((i) => (
              <div className="line" key={i.id}>
                <div className="thumb">{i.product ? <ProductImage p={i.product} /> : null}</div>
                <div>
                  {i.product ? <Link className="name" href={`/product/${i.product.slug}`}>{i.product.name}</Link> : <span className="name">Unavailable item</span>}
                  {i.product && !i.problem ? <div className="hint">{[i.product.software, fileSizeLabel(i.product.fileSize)].filter(Boolean).join(" · ")}</div> : null}
                  {i.problem ? <div className="alert err" style={{ marginTop: 6, padding: "6px 10px" }} role="alert">{i.problem}</div> : null}
                  <div className="ctl"><form action={removeFromCart.bind(null, i.id)}><button className="btn-link" type="submit">Remove</button></form></div>
                </div>
                <div className="price">{i.product && !i.problem ? priceLabel(i.product.priceCents) : "-"}</div>
              </div>
            ))}
          </div>

          <aside className="box sticky">
            <h2>Order summary</h2>
            <div className="sum total"><span>Total</span><span>{priceLabel(total)}</span></div>
            {valid ? (
              <Link className="btn primary block" href="/checkout">Checkout</Link>
            ) : (
              <span className="btn primary block" aria-disabled="true">Fix the items above to continue</span>
            )}
            <p className="hint">Download links appear as soon as you check out.</p>
          </aside>
        </div>
      )}
    </div></main>
  );
}
