import { getCart } from "./cart";
import { getProductsByIds, isBuyable, type ProductRow } from "./data";

export type CartItem = { product: ProductRow | null; id: number; problem: string | null };

/** The cart joined with live product data, plus the total. Prices always come from the database. Each asset is bought once (one licence). */
export async function cartView() {
  const lines = await getCart();
  const byId = new Map((await getProductsByIds(lines.map((l) => l.id))).map((p) => [p.id, p]));
  const items: CartItem[] = lines.map((l) => {
    const p = byId.get(l.id) ?? null;
    return { product: p, id: l.id, problem: !p || !isBuyable(p) ? "This item is no longer available." : null };
  });
  const total = items.reduce((t, i) => (i.product && !i.problem ? t + i.product.priceCents : t), 0);
  return { items, total, valid: items.length > 0 && items.every((i) => !i.problem) };
}
