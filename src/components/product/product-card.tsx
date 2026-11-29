import { optimizeImageUrl } from "@/lib/domain/images";
import type { Product } from "@/lib/catalog";
import { StockBadge } from "@/components/product/stock-badge";
import { Price } from "@/components/ui/price";
import { AddToCartButton } from "@/components/cart/add-to-cart";
import { TrackedLink } from "@/components/analytics/tracked-link";
import { QuickView } from "@/components/product/quick-view";
import { NoPhoto } from "@/components/product/no-photo";

export function ProductCard({ product: p }: { product: Product }) {
  const finishes = p.finishes ?? [];
  const many = finishes.length > 1;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface transition-[border-color,box-shadow] duration-200 hover:border-[#c9cdc5] hover:shadow-[var(--shadow-pop)]">
      <div className="relative">
        {/* The picture link duplicates the title link below, so it is hidden from keyboard and screen-reader users. */}
        <TrackedLink event="product_click" href={`/product/${p.slug}`} className="block" aria-hidden="true" tabIndex={-1}>
          <div className="stage aspect-square !border-0 !border-b !border-line">
            {p.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- remote owner-supplied URLs; sized by aspect box to avoid layout shift
              <img src={optimizeImageUrl(p.image.url, 500)} alt={p.image.alt} width={400} height={400} loading="lazy" decoding="async" className="h-full w-full object-contain p-3 transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
            ) : (
              <NoPhoto categoryName={p.categoryName} categorySlug={p.categorySlug} />
            )}
          </div>
        </TrackedLink>
        <div className="absolute right-2 top-2">
          <QuickView iconOnly p={{ id: p.id, slug: p.slug, name: p.variantLabel && !many ? `${p.name} — ${p.variantLabel}` : p.name, brand: p.brand, description: p.description, price: p.price, salePrice: p.salePrice, saleMsLeft: p.saleMsLeft, stock: p.stock, image: p.image, hasFinishes: many, categoryName: p.categoryName, categorySlug: p.categorySlug }} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        {p.brand && <p className="truncate text-sm text-muted">{p.brand}</p>}
        <h3 className="mt-0.5 line-clamp-2 min-h-[2.5rem] font-sans text-[0.9375rem] font-medium leading-5 tracking-normal">
          <TrackedLink event="product_click" href={`/product/${p.slug}`} className="transition-colors hover:text-accent">{p.name}</TrackedLink>
        </h3>
        {many && (
          <ul className="mt-2 flex items-center gap-1.5" aria-label={`${finishes.length} finishes: ${finishes.map((f) => f.label).join(", ")}`}>
            {finishes.slice(0, 5).map((f) => (
              <li key={f.label} className="swatch-dot !h-4 !w-4 !rounded-full" style={{ background: f.hex ?? "#c9cdc5", opacity: f.inStock ? 1 : 0.45 }} title={f.label} />
            ))}
            {finishes.length > 5 && <li className="text-sm text-muted">+{finishes.length - 5}</li>}
          </ul>
        )}
        <div className="mt-2"><Price price={p.price} salePrice={p.salePrice} saleMsLeft={p.saleMsLeft} /></div>
        <div className="mt-1"><StockBadge stock={p.stock} /></div>
        <div className="mt-auto pt-3">
          {many
            ? <TrackedLink event="product_click" href={`/product/${p.slug}`} className="btn btn-ti w-full">Choose finish</TrackedLink>
            : <AddToCartButton productId={p.id} name={p.variantLabel ? `${p.name} — ${p.variantLabel}` : p.name} disabled={p.stock <= 0} compact />}
        </div>
      </div>
    </article>
  );
}
