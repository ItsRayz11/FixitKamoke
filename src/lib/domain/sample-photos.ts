/**
 * Sample photos. The first catalogue was entered with drawings (/products/<name>.svg). Until the owner uploads real photos, a
 * drawing is replaced by a stock photo of the same KIND of item, always labelled "Sample photo" where it is shown. A drawing
 * with no fair stand-in is dropped (the card then says a photo is coming). Any uploaded photo is untouched and wins at once.
 */
const SAMPLES = new Set([
  "wireless-earbuds-pro", "over-ear-headphones", "wired-earphones-mic", "gan-charger-65w", "fast-charger-20w", "wireless-mouse",
  "wireless-keyboard", "power-bank-10000", "braided-usb-c-cable-2m", "lightning-cable-1m", "portable-bluetooth-speaker",
]);

export interface ProductImage { url: string; alt: string; sample?: boolean }

/** SQL sort key that puts the drawings after any uploaded photo, so a card shows the real photo even when it was added last. */
export const DRAWING_LAST_SQL = "(i.url ~ '^/products/[a-z0-9-]+[.]svg$')";

export function resolvePhoto(url: string, alt: string): ProductImage | null {
  const drawing = /^\/products\/([a-z0-9-]+)\.svg$/.exec(url);
  if (!drawing) return { url, alt };
  return SAMPLES.has(drawing[1]) ? { url: `/images/samples/${drawing[1]}.webp`, alt: `Sample photo: ${alt}`, sample: true } : null;
}

/** All photos of one product. As soon as one real photo exists, the samples go. */
export function resolvePhotos(rows: { url: string; alt: string }[]): ProductImage[] {
  const all = rows.map((r) => resolvePhoto(r.url, r.alt)).filter((x): x is ProductImage => x !== null);
  const own = all.filter((x) => !x.sample);
  return own.length ? own : all;
}

/** A brand worth printing: "Generic" typed into the brand field is not one. */
export const shownBrand = (brand: string | null): string | null => (brand && !/^(generic|no brand|n\/?a|none)$/i.test(brand.trim()) ? brand : null);
