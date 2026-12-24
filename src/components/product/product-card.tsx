import { optimizeImageUrl } from "@/lib/domain/images";
import type { Product } from "@/lib/catalog";
import { availability } from "@/lib/domain/availability";
import { Price } from "@/components/ui/price";
import { AddToCartButton } from "@/components/cart/add-to-cart";
import { TrackedLink } from "@/components/analytics/tracked-link";
import { QuickView } from "@/components/product/quick-view";
import { shownBrand } from "@/lib/domain/sample-photos";
import { SampleTag } from "@/components/product/sample-tag";
import { NoPhoto } from "@/components/product/no-photo";
import { readingsFor } from "@/components/ui/readout";

/**
 * From ref-236 #5: a hairline frame over the whole card, the photo, then the name and price; the ink add bar rises inside the
 * photo, 12 px from its edges, on hover or keyboard focus. On touch screens, where there is no hover, the bar sits under the
 * price instead, so it never covers the photo. Under the name, one readout line: the two numbers that matter.
 */
export function ProductCard({ product: p }: { product: Product }) {
  const finishes = p.finishes ?? [];
  const many = finishes.length > 1;
  const a = availability(p.stock);
  const reading = readingsFor(p, 2);
  const label = p.variantLabel && !many ? `${p.name} — ${p.variantLabel}` : p.name;
  return (
    <article className="card group relative h-full bg-surface">
      <div className="card-photo relative overflow-hidden">
        {/* The picture link duplicates the title link below, so it is hidden from keyboard and screen-reader users. */}
        <TrackedLink event="product_click" href={`/product/${p.slug}`} className="block" aria-hidden="true" tabIndex={-1}>
          <div className="aspect-square bg-[var(--stage)]">
            {p.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- remote owner-supplied URLs; sized by aspect box to avoid layout shift
              <img src={optimizeImageUrl(p.image.url, 500)} alt={p.image.alt} width={400} height={400} loading="lazy" decoding="async" className={`h-full w-full transition-transform duration-700 ease-[var(--ease-out)] motion-safe:group-hover:scale-[1.04] ${p.image.sample ? "object-cover" : "object-contain p-4"}`} />
            ) : (
              <NoPhoto categoryName={p.categoryName} categorySlug={p.categorySlug} caption="Photo coming soon" />
            )}
          </div>
        </TrackedLink>
        <div className="absolute right-2 top-2 z-10">
          <QuickView iconOnly p={{ id: p.id, slug: p.slug, name: label, brand: shownBrand(p.brand), description: p.description, price: p.price, salePrice: p.salePrice, saleEndsAt: p.saleEndsAt, saleCountdown: p.saleCountdown, stock: p.stock, image: p.image, hasFinishes: many, categoryName: p.categoryName, categorySlug: p.categorySlug }} />
        </div>
        {p.image?.sample && <SampleTag />}
      </div>
      <div className="flex flex-col items-center gap-1.5 px-3 pb-4 pt-3.5 text-center sm:px-4">
        <h3 className="line-clamp-2 font-sans text-[0.9375rem] font-semibold leading-5 tracking-normal">
          <TrackedLink event="product_click" href={`/product/${p.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">{p.name}</TrackedLink>
        </h3>
        {reading.length > 0 && (
          <p className="max-w-full truncate font-mono text-xs text-muted">
            {/* Phones show the first reading only, so it is read whole instead of cut off. */}
            {reading.map((r, i) => <span key={r.k} className={i > 0 ? "max-sm:hidden" : undefined}>{i > 0 && "  ·  "}{r.v}</span>)}
          </p>
        )}
        {many && (
          <ul className="flex items-center gap-1.5" aria-label={`${finishes.length} finishes: ${finishes.map((f) => f.label).join(", ")}`}>
            {finishes.slice(0, 5).map((f, i) => (
              <li key={`${i}-${f.label}`} className="h-3.5 w-3.5 rounded-full border border-black/15" style={{ background: f.hex ?? "#c7cbc3", opacity: f.inStock ? 1 : 0.45 }} title={f.label} />
            ))}
            {finishes.length > 5 && <li className="text-xs text-muted">+{finishes.length - 5}</li>}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 pt-1">
          <Price price={p.price} salePrice={p.salePrice} saleEndsAt={p.saleEndsAt} saleCountdown={p.saleCountdown} />
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <span aria-hidden="true" className="lamp !h-[5px] !w-4" data-state={a === "out_of_stock" ? "off" : a === "low_stock" ? undefined : "ok"} />
            {a === "in_stock" ? "In stock" : a === "low_stock" ? `${p.stock} left` : "Out of stock"}
          </span>
        </div>
      </div>
      <div className="card-bar z-10">
        {many
          ? <TrackedLink event="product_click" href={`/product/${p.slug}`} className="btn btn-primary w-full">Choose a finish<span className="sr-only">: {p.name}</span></TrackedLink>
          : <AddToCartButton productId={p.id} name={label} image={p.image} disabled={p.stock <= 0} max={p.stock} />}
      </div>
    </article>
  );
}
