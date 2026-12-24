export interface CartViewLine { productId: string; slug: string; name: string; image: string | null; sampleImage: boolean; unitPrice: number; regularPrice: number; quantity: number; stock: number; lineTotal: number; problem: string | null }

export interface CartView {
  lines: CartViewLine[];
  subtotal: number;
  /** What the same items would cost with no sale prices, and the difference. Zero when nothing is on sale. */
  regularTotal: number;
  saleSavings: number;
  /** Product ids that no longer exist or are unpublished. */
  missing: string[];
}

export const EMPTY_VIEW: CartView = { lines: [], subtotal: 0, regularTotal: 0, saleSavings: 0, missing: [] };

/** One cart line with everything that follows from its quantity: the total and what is wrong with it. */
export function cartLine(l: Omit<CartViewLine, "lineTotal" | "problem">): CartViewLine {
  return { ...l, lineTotal: l.unitPrice * l.quantity, problem: l.stock <= 0 ? "Out of stock" : l.quantity > l.stock ? `Only ${l.stock} available` : null };
}

export function cartView(lines: CartViewLine[], missing: string[]): CartView {
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const regularTotal = lines.reduce((s, l) => s + l.regularPrice * l.quantity, 0);
  return { lines, subtotal, regularTotal, saleSavings: regularTotal - subtotal, missing };
}

/**
 * The last prices and stock from the server with the quantities the customer has now, so a tap shows at once instead of
 * after a round trip. A product the server has not described yet is left out until it answers.
 */
export function withQuantities(view: CartView, cart: { productId: string; quantity: number }[]): CartView {
  const now = new Map(cart.map((l) => [l.productId, l.quantity]));
  return cartView(
    view.lines.flatMap((l) => { const quantity = now.get(l.productId); return quantity ? [cartLine({ ...l, quantity })] : []; }),
    view.missing.filter((id) => now.has(id)),
  );
}

/** Nothing can be ordered while a line is wrong or a product is gone. */
export const cartBlocked = (view: CartView) => view.missing.length > 0 || view.lines.some((l) => l.problem !== null);

/** One tap on + or −. Up stops at what there is; down from more than there is goes straight to what there is. */
export function nextQuantity(now: number, by: 1 | -1, most: number): number {
  if (by > 0) return now < most ? now + 1 : now;
  return now > most && most > 0 ? most : now - 1;
}
