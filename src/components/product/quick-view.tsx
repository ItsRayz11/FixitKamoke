"use client";

import Link from "next/link";
import { Sheet } from "@/components/ui/sheet";
import { Price } from "@/components/ui/price";
import { StockBadge } from "@/components/product/stock-badge";
import { AddToCartButton } from "@/components/cart/add-to-cart";
import { optimizeImageUrl } from "@/lib/domain/images";
import { markdownToText } from "@/lib/markdown";
import type { ProductImage } from "@/lib/domain/sample-photos";
import { SampleTag } from "@/components/product/sample-tag";
import { NoPhoto } from "@/components/product/no-photo";

export interface QuickViewProduct {
  id: string; slug: string; name: string; brand: string | null; description: string; price: number; salePrice: number | null; saleEndsAt: number | null; saleCountdown: boolean; stock: number;
  image: ProductImage | null; hasFinishes: boolean;
  categoryName?: string | null; categorySlug?: string | null;
}

/** A fast look at a product without leaving the list: photo, real price, real stock, and the buy button. Finishes go to the full page. */
export function QuickView({ p, iconOnly = false }: { p: QuickViewProduct; iconOnly?: boolean }) {
  const blurb = markdownToText(p.description, 220);
  return (
    <Sheet
      title={p.name}
      description={p.brand ?? undefined}
      trigger={iconOnly
        ? <><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.75" /></svg><span className="max-sm:sr-only">Quick view</span><span className="sr-only">: {p.name}</span></>
        : <>Quick view<span className="sr-only">: {p.name}</span></>}
      triggerClassName={iconOnly
        ? "inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-line bg-surface/95 text-xs font-semibold text-text-2 sm:px-3 shadow-[var(--shadow-card)] transition-colors hover:text-text hover:border-[#c9cdc5]"
        : "inline-flex min-h-11 items-center rounded-[var(--radius-sm)] px-2 text-sm font-medium underline underline-offset-4-offset-4 hover:underline"}
    >
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="stage aspect-square min-w-0">
          {p.image
            // eslint-disable-next-line @next/next/no-img-element -- owner-supplied remote URL; the box reserves the size
            ? <img src={optimizeImageUrl(p.image.url, 600)} alt={p.image.alt} width={480} height={480} loading="lazy" decoding="async" className={`h-full w-full ${p.image.sample ? "object-cover" : "object-contain p-2"}`} />
            : <NoPhoto categoryName={p.categoryName} categorySlug={p.categorySlug} />}
          {p.image?.sample && <SampleTag />}
        </div>
        <div className="min-w-0 space-y-3">
          <Price price={p.price} salePrice={p.salePrice} saleEndsAt={p.saleEndsAt} saleCountdown={p.saleCountdown} size="lg" />
          <div><StockBadge stock={p.stock} /></div>
          {blurb && <p className="text-sm leading-relaxed text-text-2">{blurb}</p>}
          {p.hasFinishes
            ? <Link href={`/product/${p.slug}`} className="btn btn-primary w-full">Choose a finish</Link>
            : <AddToCartButton productId={p.id} name={p.name} image={p.image} disabled={p.stock <= 0} max={p.stock} />}
          <Link href={`/product/${p.slug}`} className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">See full details</Link>
        </div>
      </div>
    </Sheet>
  );
}
