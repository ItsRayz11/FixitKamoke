import { optimizeImageUrl } from "@/lib/domain/images";
import Link from "next/link";
import { collapseFinishes, listProducts, popularCategories } from "@/lib/catalog";
import { ProductCard } from "@/components/product/product-card";
import { getStore } from "@/lib/settings";
import { whatsappLink } from "@/lib/whatsapp";
import { RecentlyViewed } from "@/components/product/recently-viewed";
import { Price } from "@/components/ui/price";
import { getDb } from "@/lib/db";
import { latestApprovedReviews } from "@/lib/reviews";
import { listPublishedPosts } from "@/lib/blog";
import { getShippingConfig } from "@/lib/orders/create-order";
import { formatPKR } from "@/lib/domain/money";
import { CategoryIcon } from "@/components/home/category-icon";
import { businessJsonLd } from "@/lib/business-jsonld";

export const dynamic = "force-dynamic";

const STEPS = [
  ["Tell us the phone and the fault", "Send a repair request in a minute. No payment is taken."],
  ["We review and give an estimate", "We contact you with an estimate. It is not a final price until we confirm it."],
  ["You approve, then we repair", "Work only starts once you agree. Track progress with your reference."],
] as const;

const WHY = [
  ["Clear PKR prices", "Every price is shown up front, and the delivery fee is agreed before your order is confirmed."],
  ["Real stock", "Availability on each product is the real count, checked again when you order."],
  ["Repairs you approve", "We share a price and wait for your go-ahead before any repair work starts."],
  ["Track by reference", "Follow any order or repair with its reference number."],
] as const;

function Arrow() {
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
}

function SectionHead({ id, title, link }: { id: string; title: string; link?: { href: string; label: string } }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 id={id} className="section-title">{title}</h2>
      {link && (
        <Link href={link.href} className="inline-flex min-h-11 flex-none items-center gap-1.5 text-[0.9375rem] font-medium text-accent transition-colors hover:text-accent-strong">
          {link.label}<Arrow />
        </Link>
      )}
    </div>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex gap-0.5 text-text" aria-label={`${rating} out of 5 stars`} role="img">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill={i < rating ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" className={i < rating ? "" : "text-line"}>
          <path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.2 9.4l6.1-.8z" />
        </svg>
      ))}
    </span>
  );
}

export default async function HomePage() {
  const db = await getDb();
  const [categories, featuredRaw, reviews, guides, shipping, store] = await Promise.all([
    popularCategories(6),
    listProducts({ inStock: true, limit: 24 }),
    latestApprovedReviews(db, 3),
    listPublishedPosts(3),
    getShippingConfig(db),
    getStore(),
  ]);
  const collapsed = collapseFinishes(featuredRaw);
  // Only products whose sale price is genuinely in force right now. They get their own section, so the main list skips them.
  const offers = collapsed.filter((p) => p.salePrice !== null).slice(0, 4);
  const offerIds = new Set(offers.map((p) => p.id));
  const featured = collapsed.filter((p) => !offerIds.has(p.id)).slice(0, 8);
  const spot = featured.find((p) => p.image) ?? null;
  const wa = whatsappLink({ kind: "general" }, store.whatsappNumber);
  const zones = (shipping?.zones ?? []).slice(0, 4);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessJsonLd(store)).replace(/</g, "\\u003c") }} />
      {/* Hero: what the shop does, two actions, and one real product hanging on the bench with its price tag */}
      <section className="relative overflow-hidden bg-ink text-on-dark">
        <div className="container-x grid gap-10 pb-12 pt-10 sm:pb-16 sm:pt-14 lg:min-h-[min(640px,calc(100svh-4rem))] lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:py-20">
          <div>
            <h1 className="max-w-[15ch] text-[2.5rem] font-semibold leading-[1.04] text-white sm:text-[3.5rem] lg:text-[4rem]">
              {store.heroTitle ?? "Phone accessories and dependable repairs in Kamoki"}
            </h1>
            <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-on-dark-2">
              {store.heroSubtitle ?? "Clear PKR prices, real stock, and repairs you approve before any work starts."}
            </p>
            <div className="mt-8 grid gap-3 sm:flex">
              <Link href="/shop" className="btn btn-light !min-h-12 sm:px-6">Shop now</Link>
              <Link href="/repairs" className="btn btn-glass !min-h-12 sm:px-6">Book a repair</Link>
            </div>
            {wa && (
              <p className="mt-6 text-[0.9375rem] text-on-dark-2">
                Not sure what fits your phone? <a href={wa} target="_blank" rel="noopener noreferrer" className="text-white underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white">Ask on WhatsApp</a>
              </p>
            )}
          </div>

          {spot && (
            <Link href={`/product/${spot.slug}`} className="group relative block w-full max-w-md justify-self-center overflow-hidden rounded-[var(--radius-xl)] bg-[var(--stage)] text-text lg:max-w-none">
              <div className="relative aspect-[5/4] sm:aspect-[4/3]">
                {/* eslint-disable-next-line @next/next/no-img-element -- owner-supplied remote URL; size reserved by the aspect box */}
                <img src={optimizeImageUrl(spot.image!.url, 900)} alt={spot.image!.alt} width={720} height={540} fetchPriority="high" decoding="async" className="h-full w-full object-contain p-8 transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-[1.02] motion-reduce:transition-none sm:p-10" />
                <span className="tag-swing absolute left-5 top-5 [--tag-hole:var(--stage)]">
                  <Price price={spot.price} salePrice={spot.salePrice} tag />
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-line bg-surface px-5 py-4">
                <div className="min-w-0">
                  <p className="text-sm text-muted">On the bench today</p>
                  <p className="truncate font-medium">{spot.name}</p>
                </div>
                <span className="inline-flex flex-none items-center gap-1.5 text-sm font-medium text-accent">View<Arrow /></span>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Popular categories, ranked by real views and stock */}
      {categories.length > 0 && (
        <section className="container-x pt-12 sm:pt-16" aria-labelledby="cats">
          <SectionHead id="cats" title="Shop by category" />
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
            {categories.map((c) => (
              <li key={c.id} className="reveal">
                <Link href={`/category/${c.slug}`} className="flex h-full min-h-24 flex-col justify-between gap-4 rounded-[var(--radius-lg)] border border-line bg-surface p-4 transition-colors hover:border-[#c9cdc5] hover:bg-[#fbfbf9]">
                  <CategoryIcon name={c.name} slug={c.slug} />
                  <span>
                    <span className="block font-medium leading-snug">{c.name}</span>
                    <span className="tabular mt-0.5 block text-sm text-muted">{c.inStock > 0 ? `${c.inStock} in stock` : "Currently sold out"}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Featured products with exact prices */}
      <section className="container-x pt-12 sm:pt-16" aria-labelledby="featured">
        <SectionHead id="featured" title="Available now" link={{ href: "/shop", label: "View all" }} />
        {featured.length === 0 ? (
          <p className="mt-5 rounded-[var(--radius-lg)] border border-dashed border-line bg-surface p-8 text-center text-text-2">
            Products are being added. Please check back soon, or message us to ask about an item.
          </p>
        ) : (
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {/* Six on phones (three rows), eight from tablet up. */}
            {featured.map((p, i) => <li key={p.id} className={i >= 6 ? "max-sm:hidden" : undefined}><ProductCard product={p} /></li>)}
          </ul>
        )}
      </section>

      {offers.length > 0 && (
        <section className="container-x pt-12 sm:pt-16" aria-labelledby="offers">
          <SectionHead id="offers" title="Special offers" link={{ href: "/shop", label: "All products" }} />
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {offers.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
          </ul>
        </section>
      )}

      <RecentlyViewed />

      {/* Repairs: the three steps as one job ticket, with the customer's approval as the stamp */}
      <section className="mt-16 bg-ink py-14 text-on-dark sm:mt-20 sm:py-20" aria-labelledby="repair">
        <div className="container-x grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16">
          <div>
            <h2 id="repair" className="section-title text-white">Repairs, confirmed before we start</h2>
            <p className="mt-3 max-w-md text-on-dark-2">Estimates are not final prices until we confirm them with you.</p>
            <Link href="/repairs" className="btn btn-light mt-7 w-full sm:w-auto sm:px-6">Request a repair</Link>
          </div>
          <div className="relative rounded-[var(--radius-xl)] bg-[var(--tag-paper)] p-2 text-[var(--tag-ink)]">
            <ol className="grid rounded-[calc(var(--radius-xl)-8px)] border border-dashed border-[#2a241433] md:grid-cols-3">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="reveal relative border-dashed border-[#2a241433] p-5 not-last:border-b md:not-last:border-b-0 md:not-last:border-r">
                  <span className="tabular text-sm text-[#6b5f43]">Step {i + 1}</span>
                  <p className="mt-2 font-medium leading-snug">{t}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4d4430]">{d}</p>
                </li>
              ))}
            </ol>
            <span aria-hidden="true" className="stamp-in absolute -bottom-4 right-6 rotate-[-6deg] rounded-md border-2 border-accent bg-[var(--tag-paper)] px-3 py-1 text-sm font-semibold text-accent">
              Approved by you
            </span>
          </div>
        </div>
      </section>

      {/* Why shop here: only things the shop really does */}
      <section className="container-x pt-14 sm:pt-20" aria-labelledby="why">
        <SectionHead id="why" title="Why shop with Fixit" />
        <ul className="mt-6 grid gap-x-8 gap-y-6 border-t border-line pt-6 sm:grid-cols-2 lg:grid-cols-4">
          {WHY.map(([t, d]) => (
            <li key={t}>
              <p className="font-medium">{t}</p>
              <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-text-2">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Transparent delivery and support */}
      <section className="container-x pt-14 sm:pt-20" aria-label="Delivery and support">
        <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
          <div className="rounded-[var(--radius-xl)] border border-line bg-surface p-5 sm:p-6">
            <h2 className="text-xl">Delivery</h2>
            {zones.length > 0 ? (
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {zones.map((z) => (
                  <li key={z.id} className="flex items-baseline justify-between gap-4 py-3">
                    <span className="min-w-0">
                      <span className="block font-medium">{z.label}</span>
                      <span className="block text-sm text-muted">
                        {[z.etaDays ? `${z.etaDays[0]}–${z.etaDays[1]} days` : null, z.codAvailable ? "cash on delivery" : null].filter(Boolean).join(", ")}
                      </span>
                    </span>
                    <span className="tabular flex-none font-medium">{z.fee === 0 ? "Free" : formatPKR(z.fee)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-text-2">Enter your city at checkout. We confirm the delivery fee with you before your order is confirmed, and you can still cancel then.</p>
            )}
            {zones.length > 0 && <p className="mt-4 text-sm text-muted">If we cannot confirm a rate for your city automatically, we tell you before the order is confirmed.</p>}
          </div>
          <div className="flex flex-col rounded-[var(--radius-xl)] border border-line bg-surface p-5 sm:p-6">
            <h2 className="text-xl">Support</h2>
            <dl className="mt-4 space-y-3 text-[0.9375rem]">
              {store.address && <div><dt className="text-sm text-muted">Shop</dt><dd>{store.address}</dd></div>}
              {store.openingHours && <div><dt className="text-sm text-muted">Hours</dt><dd>{store.openingHours}</dd></div>}
              <div><dt className="sr-only">Tracking</dt><dd className="text-text-2">Track any order or repair with its reference number.</dd></div>
            </dl>
            <div className="mt-auto flex flex-wrap gap-2 pt-6">
              {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-primary">WhatsApp us</a>}
              <Link href="/contact" className="btn btn-ti">Contact</Link>
              <Link href="/track" className="btn btn-ti">Track order</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Real customer reviews, only when they exist */}
      {reviews.length > 0 && (
        <section className="container-x pt-14 sm:pt-20" aria-labelledby="reviews">
          <SectionHead id="reviews" title="What customers say" />
          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {reviews.map((r) => (
              <li key={r.id} className="flex flex-col rounded-[var(--radius-lg)] border border-line bg-surface p-5">
                <Stars rating={r.rating} />
                <p className="mt-3 line-clamp-5 leading-relaxed">{r.body}</p>
                <p className="mt-auto pt-4 text-sm text-muted">{r.authorName}, verified purchase of <Link href={`/product/${r.productSlug}`} className="underline underline-offset-4">{r.productName}</Link></p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Buying guides */}
      {guides.length > 0 && (
        <section className="container-x pt-14 sm:pt-20" aria-labelledby="guides">
          <SectionHead id="guides" title="Buying guides" link={{ href: "/blog", label: "All guides" }} />
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {guides.map((g) => (
              <li key={g.id}>
                <Link href={`/blog/${g.slug}`} className="group grid gap-1 py-5 transition-colors md:grid-cols-[1fr_1.4fr_auto] md:items-baseline md:gap-8">
                  <span className="font-display text-lg font-medium leading-snug group-hover:text-accent">{g.title}</span>
                  {g.excerpt ? <span className="line-clamp-2 text-[0.9375rem] text-text-2">{g.excerpt}</span> : <span />}
                  <span className="hidden text-accent md:inline-flex"><Arrow /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
