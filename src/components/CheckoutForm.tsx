"use client";

import { useActionState } from "react";
import { placeOrder } from "@/app/actions/checkout";

type V = { name?: string; email?: string };

export default function CheckoutForm({ prefill, paymentNote }: { prefill: V; paymentNote: string }) {
  const [state, action, pending] = useActionState(placeOrder, undefined);
  const v = (k: string, d = "") => (typeof state?.values?.[k] === "string" ? (state.values![k] as string) : d);
  return (
    <form action={action} className="stack">
      <div className="box">
        <h2>Your details</h2>
        <div className="field"><label htmlFor="name">Name</label><input className="input" id="name" name="name" autoComplete="name" required defaultValue={v("name", prefill.name ?? "")} /></div>
        <div className="field"><label htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" autoComplete="email" required defaultValue={v("email", prefill.email ?? "")} /><span className="hint">Identifies your order. No account needed. Save the order page link to download again later.</span></div>
      </div>
      <div className="box">
        <h2>Payment</h2>
        <p className="hint" style={{ margin: 0 }}>{paymentNote}</p>
      </div>
      {state?.error ? <div className="alert err" role="alert">{state.error}</div> : null}
      <button className="btn primary block" type="submit" disabled={pending}>{pending ? "Placing order..." : "Complete order"}</button>
    </form>
  );
}
