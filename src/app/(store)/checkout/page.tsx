import type { Metadata } from "next";
import { redirect } from "next/navigation";
import CheckoutForm from "@/components/CheckoutForm";
import { getUser } from "@/lib/auth";
import { cartView } from "@/lib/cartview";
import { priceLabel } from "@/lib/format";
import { PAYMENT_NOTE } from "@/lib/store";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const { items, total, valid } = await cartView();
  if (!items.length || !valid) redirect("/cart");
  const user = await getUser();

  return (
    <main className="page"><div className="wrap">
      <p className="eyebrow">Checkout</p>
      <h1>Checkout</h1>
      <div className="two">
        <CheckoutForm prefill={{ name: user?.name, email: user?.email }} paymentNote={PAYMENT_NOTE} />
        <aside className="box sticky">
          <h2>Your order</h2>
          {items.map((i) => (
            <div className="sum" key={i.id}><span>{i.product!.name}</span><span className="price">{priceLabel(i.product!.priceCents)}</span></div>
          ))}
          <div className="sum total"><span>Total</span><span>{priceLabel(total)}</span></div>
        </aside>
      </div>
    </div></main>
  );
}
