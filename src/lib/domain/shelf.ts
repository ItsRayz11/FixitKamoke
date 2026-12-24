/** One thing on the shelf, reduced to its price. Finishes of one product share `item`. */
export interface ShelfPrice { item: string; categorySlug: string | null; price: number; salePrice: number | null; saleEndsAt: number | null }

const now = (p: ShelfPrice) => p.salePrice ?? p.price;
const earliest = (ends: (number | null)[]) => { const t = ends.filter((e): e is number => e !== null); return t.length ? Math.min(...t) : null; };

/** The lowest price of a kind, and until when it is sure to hold (null: no end). Null when nothing of the kind is in stock. */
export function lowestPrice(shelf: ShelfPrice[], categorySlug: string): { price: number; until: number | null } | null {
  const own = shelf.filter((p) => p.categorySlug === categorySlug);
  if (!own.length) return null;
  const price = Math.min(...own.map(now));
  return { price, until: earliest(own.filter((p) => now(p) === price).map((p) => p.saleEndsAt)) };
}

/**
 * What is on offer: how many products (a product in several finishes counts once), the largest cut in %, until when those two
 * numbers hold, and when the last sale is over (null: a sale has no end).
 */
export function offerFacts(shelf: ShelfPrice[]): { count: number; cut: number; exactUntil: number | null; overAt: number | null } {
  const on = shelf.filter((p) => p.salePrice !== null);
  if (!on.length) return { count: 0, cut: 0, exactUntil: null, overAt: null };
  const ends = on.map((p) => p.saleEndsAt);
  return {
    count: new Set(on.map((p) => p.item)).size,
    cut: Math.max(...on.map((p) => Math.round(((p.price - p.salePrice!) / p.price) * 100))),
    exactUntil: earliest(ends),
    overAt: ends.includes(null) ? null : Math.max(...(ends as number[])),
  };
}
