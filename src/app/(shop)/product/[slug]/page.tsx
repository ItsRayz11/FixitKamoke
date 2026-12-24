import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { availability, collapseFinishes, compatibleProducts, effectivePrice, getProductBySlug, getProductImages, getSpinFrames, getVariants, relatedProducts } from "@/lib/catalog";
import { ProductShowcase } from "@/components/product/product-showcase";
import { ProductView } from "@/components/product/product-view";
import { RecentlyViewed } from "@/components/product/recently-viewed";
import { site } from "@/config/site";
import { getStore } from "@/lib/settings";
import { whatsappLink } from "@/lib/whatsapp";
import { ProductCard } from "@/components/product/product-card";
import { getDb } from "@/lib/db";
import { approvedReviews } from "@/lib/reviews";
import { postsForProduct } from "@/lib/blog";
import { getShippingConfig } from "@/lib/orders/create-order";
import { formatPKR } from "@/lib/domain/money";
import { markdownToText, renderMarkdown } from "@/lib/markdown";
import { policiesForProduct } from "@/lib/policies";
import { Suspense } from "react";
import { ReviewArea, WishlistButton } from "@/components/product/product-personal";
import { shownBrand } from "@/lib/domain/sample-photos";
import { Roll } from "@/components/ui/readout";

// Cached for everyone (ISR): built on the first visit, then refreshed at most every 15 minutes, and at once when the
// owner changes a product, stock or review (see refreshStorefront). The per-person parts load in the browser.
export const revalidate = 900;
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return { title: "Product not found" };
  const title = p.seoTitle?.trim() || (p.variantLabel ? `${p.name} — ${p.variantLabel}` : p.name);
  return {
    title,
    description: p.seoDescription?.trim() || markdownToText(p.description, 155) || `${p.name} at Fixit.`,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title, images: p.image && !p.image.sample ? [p.image.url] : undefined },
  };
}

const SPEC_ROW = "grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound();
  const db = await getDb();
  const [images, relatedRaw, compatibleRaw, variants, guides, shipping, reviews, policy] = await Promise.all([
    getProductImages(p.id),
    relatedProducts(p),
    compatibleProducts(p),
    getVariants(p),
    postsForProduct(p.slug, 2),
    getShippingConfig(db),
    approvedReviews(db, p.id),
    policiesForProduct(p.id),
  ]);
  const spinMap = await getSpinFrames([p.id, ...variants.map((v) => v.id)]); // turntable frames, one set per finish
  const url = `${site.baseUrl}/product/${p.slug}`;
  const store = await getStore();
  const wa = whatsappLink({ kind: "product", name: p.variantLabel ? `${p.name} (${p.variantLabel})` : p.name, url }, store.whatsappNumber);
  const a = availability(p.stock);

  // Structured data uses only real catalogue facts. No ratings or review counts are ever emitted.
  const ownPhotos = images.filter((i) => !i.sample); // a sample photo is never given to search engines as this product
  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.variantLabel ? `${p.name} — ${p.variantLabel}` : p.name,
    sku: p.sku ?? undefined,
    brand: shownBrand(p.brand) ? { "@type": "Brand", name: p.brand } : undefined,
    color: p.variantLabel ?? undefined,
    description: markdownToText(p.description, 500) || undefined,
    image: ownPhotos.length ? ownPhotos.map((i) => i.url) : undefined,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "PKR",
      price: effectivePrice(p),
      availability: a === "out_of_stock" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
    },
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: site.baseUrl },
      { "@type": "ListItem", position: 2, name: "Shop", item: `${site.baseUrl}/shop` },
      ...(p.categoryName ? [{ "@type": "ListItem", position: 3, name: p.categoryName, item: `${site.baseUrl}/category/${p.categorySlug}` }] : []),
      { "@type": "ListItem", position: p.categoryName ? 4 : 3, name: p.name, item: url },
    ],
  };
  const jsonLd = [productLd, breadcrumbLd];

  // Other finishes of this same item are choices on this page, not separate recommendations.
  const others = (list: typeof relatedRaw) => collapseFinishes(list.filter((r) => !p.variantGroup || r.variantGroup !== p.variantGroup));
  const related = others(relatedRaw);
  const compatible = others(compatibleRaw);

  const specs = Object.entries(p.specs);
  const keySpecs = specs.slice(0, 4);
  const moreSpecs = specs.slice(4);
  const shownDevices = p.compatibleDevices.slice(0, 6);
  const hasMore = moreSpecs.length > 0 || Boolean(p.sku) || Boolean(shownBrand(p.brand)) || p.compatibleDevices.length > shownDevices.length;
  const zones = (shipping?.zones ?? []).slice(0, 3);

  // The readout (the site's signature): the product's real specs as a meter shows them, digits settling once; then the
  // phones it fits, each a link to everything else that fits that phone.
  const specsSlot = (shownDevices.length > 0 || keySpecs.length > 0) && (
    <section className="mt-6 space-y-4" aria-label="Compatibility and key specifications">
      {keySpecs.length > 0 && (
        <div className="overflow-hidden rounded-[10px] bg-lcd text-lcd-ink shadow-[inset_0_0_0_1px_var(--lcd-bezel),inset_0_2px_4px_rgb(29_42_28/0.12)]" data-roll="">
          <h2 className="flex items-center justify-between border-b border-[var(--lcd-bezel)] px-4 py-2 font-mono text-[0.6875rem] font-normal uppercase tracking-[0.08em] text-[var(--lcd-dim)]">
            Key specifications
          </h2>
          <dl className="font-mono text-sm">
            {keySpecs.map(([k, v]) => (
              <div key={k} className={`${SPEC_ROW} border-b border-[var(--lcd-bezel)]/70 px-4 py-2.5 last:border-b-0`}>
                <dt className="text-[var(--lcd-dim)]">{k}</dt>
                <dd className="font-medium">{/\d/.test(v) && v.length <= 14 ? <Roll value={v} /> : v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {shownDevices.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold">Fits these phones</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {shownDevices.map((d) => (
              <li key={d}><Link href={`/shop?q=${encodeURIComponent(d)}`} className="chip !min-h-9 !px-3.5 !text-[0.8125rem]">{d}</Link></li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );

  const afterBuySlot = (
    <>
      <section className="mt-6 divide-y divide-line overflow-hidden border border-line bg-surface text-sm" aria-label="Delivery, returns and warranty">
        <div className="p-3.5">
          <h2 className="font-bold">Delivery</h2>
          {zones.length > 0 ? (
            <ul className="mt-1 space-y-0.5 text-muted">
              {zones.map((z) => (
                <li key={z.id}>
                  {z.label}: {z.fee === 0 ? "free" : formatPKR(z.fee)}
                  {z.freeThreshold ? `, free over ${formatPKR(z.freeThreshold)}` : ""}
                  {z.etaDays ? `, ${z.etaDays[0]}–${z.etaDays[1]} days` : ""}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-muted">We confirm the delivery fee for your city with you before your order is confirmed.</p>
          )}
          {zones.length > 0 && <p className="mt-1 text-xs text-muted">The exact fee for your city is always shown before you place the order.</p>}
        </div>
        <div className="p-3.5">
          <h2 className="font-bold">Returns</h2>
          {policy.return ? (
            <details className="group mt-1">
              <summary className="cursor-pointer list-none">
                <span className="font-semibold">{policy.return.name}</span>
                {policy.return.summary && <span className="block text-muted">{policy.return.summary}</span>}
                <span className="mt-1 inline-flex min-h-8 items-center text-xs font-semibold underline underline-offset-4 group-open:hidden">Read the full return policy</span>
              </summary>
              <div className="mt-2 text-muted [&>*:first-child]:mt-0">{renderMarkdown(policy.return.body)}</div>
              <p className="mt-2 text-xs">See also our <Link href="/policies/returns" className="font-semibold underline underline-offset-4">returns and refunds page</Link>.</p>
            </details>
          ) : (
            <p className="mt-1 text-muted">Read how returns and refunds work in our <Link href="/policies/returns" className="font-semibold underline underline-offset-4">returns policy</Link>.</p>
          )}
        </div>
        <div className="p-3.5">
          <h2 className="font-bold">Warranty</h2>
          {policy.warranty ? (
            <details className="group mt-1">
              <summary className="cursor-pointer list-none">
                <span className="font-semibold">{policy.warranty.name}</span>
                {(policy.warranty.summary ?? p.warrantyInfo) && <span className="block text-muted">{policy.warranty.summary ?? p.warrantyInfo}</span>}
                <span className="mt-1 inline-flex min-h-8 items-center text-xs font-semibold underline underline-offset-4 group-open:hidden">Read the full warranty policy</span>
              </summary>
              <div className="mt-2 text-muted [&>*:first-child]:mt-0">{renderMarkdown(policy.warranty.body)}</div>
              <p className="mt-2 text-xs">See also our <Link href="/policies/warranty" className="font-semibold underline underline-offset-4">warranty page</Link>.</p>
            </details>
          ) : (
            <p className="mt-1 text-muted">{p.warrantyInfo ?? "No warranty has been listed for this item."} See the <Link href="/policies/warranty" className="font-semibold underline underline-offset-4">warranty policy</Link>.</p>
          )}
        </div>
      </section>
      <div className="mt-3 flex flex-wrap items-center gap-x-5">
        <WishlistButton productId={p.id} slug={p.slug} />
        {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">Ask about this product on WhatsApp</a>}
      </div>
    </>
  );

  return (
    <div className="container-x has-purchase-bar py-5 sm:py-8 lg:pb-8">
      <ProductView productId={p.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="mb-3 text-sm text-muted">
        <Link href="/shop" className="underline-offset-4 hover:text-text hover:underline">Shop</Link>
        {p.categoryName && <> / <Link href={`/category/${p.categorySlug}`} className="underline-offset-4 hover:text-text hover:underline">{p.categoryName}</Link></>}
        <span className="hidden sm:inline">{" / "}<span aria-current="page">{p.name}</span></span>
      </nav>

      <ProductShowcase
        base={{ id: p.id, slug: p.slug, name: p.name, brand: p.brand, description: p.description, price: p.price, salePrice: p.salePrice, saleEndsAt: p.saleEndsAt, saleCountdown: p.saleCountdown, stock: p.stock, images, spin: spinMap[p.id] ?? [], categoryName: p.categoryName, categorySlug: p.categorySlug }}
        variants={variants.map((v) => ({ id: v.id, slug: v.slug, label: v.label, hex: v.hex, price: v.price, salePrice: v.salePrice, saleEndsAt: v.saleEndsAt, saleCountdown: v.saleCountdown, stock: v.stock, images: v.images, spin: spinMap[v.id] ?? [] }))}
        required={p.variantRequired}
        specsSlot={specsSlot}
        afterBuySlot={afterBuySlot}
      />

      {p.description.trim() && (
        <section className="mt-8 border border-line bg-surface p-4 sm:p-5" aria-labelledby="about-item" data-testid="product-description">
          <h2 id="about-item" className="text-xl">About this product</h2>
          <div className="text-[0.9375rem] [&>*:first-child]:mt-3 [&_h2]:!mt-5 [&_h2]:!text-base [&_h3]:!mt-4 [&_h3]:!text-base">{renderMarkdown(p.description)}</div>
        </section>
      )}

      {hasMore && (
        <details className="group mt-8 border border-line bg-surface">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-base font-bold">
            Full details
            <span aria-hidden="true" className="text-xl text-muted transition-transform group-open:rotate-45">+</span>
          </summary>
          <div className="border-t border-line px-4 py-3 text-sm">
            <dl className="divide-y divide-line">
              {shownBrand(p.brand) && <div className={`${SPEC_ROW} py-2`}><dt className="text-muted">Brand</dt><dd>{p.brand}</dd></div>}
              {p.sku && <div className={`${SPEC_ROW} py-2`}><dt className="text-muted">SKU</dt><dd>{p.sku}</dd></div>}
              {moreSpecs.map(([k, v]) => <div key={k} className={`${SPEC_ROW} py-2`}><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}
              {p.compatibleDevices.length > shownDevices.length && (
                <div className={`${SPEC_ROW} py-2`}><dt className="text-muted">All compatible devices</dt><dd>{p.compatibleDevices.join(", ")}</dd></div>
              )}
            </dl>
          </div>
        </details>
      )}

      <section className="mt-10" aria-labelledby="reviews">
        <h2 id="reviews" className="text-xl">Customer reviews</h2>
        {reviews.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No reviews yet. Reviews come only from customers who received this product.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {reviews.map((r) => (
              <li key={r.id} className="border border-line bg-surface p-4 text-sm">
                <p><span aria-label={`${r.rating} out of 5 stars`}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span> <strong className="ml-2">{r.authorName}</strong> <span className="text-xs text-muted">· verified purchase{r.finish ? ` · ${r.finish}` : ""}</span></p>
                <p className="mt-1 whitespace-pre-wrap">{r.body}</p>
              </li>
            ))}
          </ul>
        )}
        <Suspense fallback={null}><ReviewArea productId={p.id} slug={p.slug} /></Suspense>
      </section>

      {compatible.length > 0 && (
        <section className="mt-16 sm:mt-24" aria-labelledby="compat">
          <h2 id="compat" className="section-title">Other accessories for the same phones</h2>
          <ul className="reveal mt-8 grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-4">{compatible.map((r) => <li key={r.id}><ProductCard product={r} /></li>)}</ul>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-16 sm:mt-24" aria-labelledby="rel">
          <h2 id="rel" className="section-title">Related products</h2>
          <ul className="reveal mt-8 grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-4">
            {related.map((r) => <li key={r.id}><ProductCard product={r} /></li>)}
          </ul>
        </section>
      )}

      <section className={`mt-10 grid gap-4 ${guides.length > 0 ? "md:grid-cols-2" : ""}`} aria-labelledby="help">
        <h2 id="help" className="sr-only">Buying advice and support</h2>
        {guides.length > 0 && <div className="border border-line bg-surface p-4">
          <h3 className="font-bold">Buying advice</h3>
            <ul className="mt-2 space-y-2 text-sm">
              {guides.map((g) => (
                <li key={g.id}><Link href={`/blog/${g.slug}`} className="font-semibold underline underline-offset-4">{g.title}</Link>{g.excerpt && <span className="block text-muted">{g.excerpt}</span>}</li>
              ))}
            </ul>
          <Link href="/blog" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">All buying guides</Link>
        </div>}
        <div className="ti-surface p-4">
          <h3 className="font-bold">Need a hand choosing?</h3>
          <p className="mt-1 text-sm">Ask us before you order, or book a repair if your phone needs fixing.</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-primary">Ask on WhatsApp</a>}
            <Link href="/contact" className="btn btn-ti">Contact us</Link>
            <Link href="/repairs" className="btn btn-ti">Book a repair</Link>
          </div>
        </div>
      </section>
      <div className="-mx-4 mt-10"><RecentlyViewed excludeId={p.id} /></div>
    </div>
  );
}
