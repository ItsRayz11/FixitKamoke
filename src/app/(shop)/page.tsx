import Image from "next/image";
import Link from "next/link";
import { optimizeImageUrl } from "@/lib/domain/images";
import { collapseFinishes, listProducts, popularCategories } from "@/lib/catalog";
import { ProductCard } from "@/components/product/product-card";
import { getStore } from "@/lib/settings";
import { whatsappLink } from "@/lib/whatsapp";
import { RecentlyViewed } from "@/components/product/recently-viewed";
import { getDb } from "@/lib/db";
import { latestApprovedReviews } from "@/lib/reviews";
import { listPublishedPosts } from "@/lib/blog";
import { getShippingConfig } from "@/lib/orders/create-order";
import { getPaymentOptions } from "@/lib/payments";
import { formatPKR } from "@/lib/domain/money";
import { markdownToText } from "@/lib/markdown";
import { CategoryIcon } from "@/components/home/category-icon";
import { businessJsonLd } from "@/lib/business-jsonld";
import { AddToCartButton } from "@/components/cart/add-to-cart";
import { Readout, Roll, readingsFor } from "@/components/ui/readout";
import { Icon, WhatsAppMark } from "@/components/ui/icon";
import { SaleTimer } from "@/components/ui/sale-timer";
import { Until } from "@/components/ui/until";
import { NoPhoto } from "@/components/product/no-photo";
import repairHands from "../../../public/images/repair-hands.jpg";
import repairBench from "../../../public/images/repair-bench.jpg";

// Cached for everyone (ISR), refreshed at most every 15 minutes and at once after admin changes (refreshStorefront).
export const revalidate = 900;

/* The repair as a reading (ref-241 #10): who acts at each step, and the light that shows whose turn it is. No invented
   durations: the shop has not given any, so each step says who acts, not how long. */
const STEPS = [
  { t: "Tell us the phone and the fault", d: "A short form or a WhatsApp message. Nothing to\u00a0pay.", who: "Your part", lamp: "off" },
  { t: "We check it and send an\u00a0estimate", d: "The fault we found and a price in rupees. An estimate is not final until we confirm it.", who: "Our part", lamp: "off" },
  { t: "The light waits for your yes", d: "No work starts until you approve the price. Questions first? Ask us.", who: "Amber: waiting for you", lamp: "wait" },
  { t: "Approved, then repaired", d: "We fix it and you follow every step with your reference number.", who: "Green: you approved", lamp: "ok" },
] as const;

const PAY_LABEL = { cod: "Cash on delivery", bank: "Bank transfer", jazzcash_manual: "JazzCash", easypaisa_manual: "Easypaisa" } as const;

function SectionHead({ id, title, link }: { id: string; title: string; link?: { href: string; label: string } }) {
  return (
    <div className="flex items-end justify-between gap-6">
      <h2 id={id} className="section-title">{title}</h2>
      {link && (
        <Link href={link.href} className="group inline-flex min-h-11 flex-none items-center gap-2 text-[0.9375rem] font-semibold text-muted transition-colors duration-400 hover:text-text">
          {link.label}<Icon name="arrow" size={16} className="transition-transform duration-300 group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex gap-0.5 text-text" aria-label={`${rating} out of 5 stars`} role="img">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill={i < rating ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" className={i < rating ? "" : "text-line-strong"}>
          <path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.2 9.4l6.1-.8z" />
        </svg>
      ))}
    </span>
  );
}

export default async function HomePage() {
  const db = await getDb();
  const [categories, featuredRaw, reviews, guides, shipping, store, pay] = await Promise.all([
    popularCategories(4),
    listProducts({ inStock: true, limit: 24 }),
    latestApprovedReviews(db, 3),
    listPublishedPosts(3),
    getShippingConfig(db),
    getStore(),
    getPaymentOptions(db),
  ]);
  const collapsed = collapseFinishes(featuredRaw);
  // Only products whose sale price is genuinely in force right now. The first gets the large block; the list skips it.
  const offers = collapsed.filter((p) => p.salePrice !== null);
  const deal = offers[0] ?? null;
  // The hero product: in stock, with a photo, and preferably with numbers to read.
  const withPhoto = collapsed.filter((p) => p.image && p.id !== deal?.id);
  const spot = withPhoto.find((p) => readingsFor(p).length >= 2) ?? withPhoto[0] ?? null;
  const rest = collapsed.filter((p) => p.id !== deal?.id && p.id !== spot?.id).slice(0, 8);
  // Whole rows only: 4 a row on desktop (2 on phones), so a lone card never hangs on a last row.
  const featured = rest.length >= 4 ? rest.slice(0, rest.length - (rest.length % 4)) : rest;
  const wa = whatsappLink({ kind: "general" }, store.whatsappNumber);
  const zones = (shipping?.zones ?? []).filter((z) => z.active !== false).slice(0, 4);
  const minFee = zones.length ? Math.min(...zones.map((z) => z.fee)) : null;
  const cod = pay.cod && zones.some((z) => z.codAvailable);
  const payWays: string[] = [
    ...(cod ? [PAY_LABEL.cod] : []),
    ...(pay.bankTransfer ? [PAY_LABEL.bank] : []),
    ...pay.wallets.map((w) => PAY_LABEL[w]),
    ...(pay.online.length ? ["Card or wallet online"] : []),
  ];

  // The fact row under the title (ref-227 #2): only facts the store's own settings make true.
  const facts = [
    "Repairs quoted before any work",
    ...(minFee !== null ? [minFee === 0 ? "Free delivery available" : `Delivery from ${formatPKR(minFee)}`] : []),
    ...(cod ? ["Cash on delivery"] : []),
  ].slice(0, 3);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessJsonLd(store)).replace(/</g, "\\u003c") }} />

      {/* Hero (ref-227 #2 without its torch): a big short title over a fact row; beside it, a product read like a meter. */}
      <section className="container-x grid gap-10 pb-16 pt-10 sm:pt-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-end lg:gap-14 lg:pb-24 lg:pt-20" aria-labelledby="hero-title">
        <div className="flex flex-col">
          <h1 id="hero-title" className="max-w-[11ch] text-[2.75rem] leading-[0.92] sm:text-[4.5rem] lg:text-[5.75rem] xl:text-[6.5rem]">
            {store.heroTitle ?? "Know what you plug in."}
          </h1>
          <p className="mt-6 max-w-[33rem] text-[1.0625rem] leading-relaxed text-text-2 sm:text-lg">
            {store.heroSubtitle ?? "Phone accessories and repairs in Kamoki. Every charger, cable and power bank shows its real numbers and its exact price in\u00a0rupees."}
          </p>
          <div className="mt-8 grid gap-3 sm:flex">
            <Link href="/shop" className="btn btn-primary !min-h-[52px] sm:px-7">Shop accessories</Link>
            <Link href="/repairs" className="btn btn-ti !min-h-[52px] sm:px-7">Get a repair quote</Link>
          </div>
          <ul className="mt-9 flex flex-wrap gap-x-8 gap-y-2.5 border-t border-line-strong pb-1 pt-[22px] text-sm font-medium text-text-2 max-sm:flex-col">
            {facts.map((f, i) => (
              <li key={f} className={`flex items-center gap-2.5 ${i > 1 ? "max-sm:hidden" : ""}`}>
                {f}
              </li>
            ))}
          </ul>
        </div>

        {spot && (
          <article className="relative border border-line bg-surface" aria-label={`From today's stock: ${spot.name}`}>
            <Link href={`/product/${spot.slug}`} className="block bg-[var(--stage)]" tabIndex={-1} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element -- owner-supplied remote URL; size reserved by the aspect box */}
              <img src={optimizeImageUrl(spot.image!.url, 900)} alt="" width={640} height={480} fetchPriority="high" decoding="async" className="aspect-[4/3] h-auto w-full object-contain p-8 sm:p-10" />
            </Link>
            <div className="flex flex-col gap-4 border-t border-line p-4 sm:p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-muted">{spot.sku ? `${spot.sku} · ` : ""}from today&rsquo;s stock</p>
                  <h2 className="mt-1 text-lg leading-snug tracking-[-0.01em]"><Link href={`/product/${spot.slug}`} className="hover:underline hover:underline-offset-4">{spot.name}</Link></h2>
                </div>
                <p className="flex-none pt-4 font-mono text-[1.375rem] font-medium leading-none tracking-[-0.02em]" data-roll="">
                  <span className="mr-1 text-[0.55em] text-muted">Rs.</span><Roll value={(spot.salePrice ?? spot.price).toLocaleString("en-PK")} />
                </p>
              </div>
              <Readout readings={readingsFor(spot, 3)} roll />
              <AddToCartButton productId={spot.id} name={spot.name} disabled={spot.stock <= 0} compact />
            </div>
          </article>
        )}
      </section>

      {/* Kinds of product (ref-236 #3's restraint): equal tiles, the label under, a count in mono, no hover fight. */}
      {categories.length > 0 && (
        <section className="border-t border-line py-16 sm:py-24" aria-labelledby="cats">
          <div className="container-x">
            <h2 id="cats" className="text-center text-xs font-semibold uppercase tracking-[0.1em] text-muted">Shop by kind</h2>
            <ul className="reveal mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:mt-14 sm:gap-6 lg:grid-cols-4">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link href={`/category/${c.slug}`} className="group block text-center">
                    <span className="flex aspect-[4/3] items-center justify-center bg-raised transition-colors duration-500 group-hover:bg-[#e4e7e0]">
                      <CategoryIcon name={c.name} slug={c.slug} size={44} className="text-text" />
                    </span>
                    <span className="mt-[18px] block text-[0.9375rem] font-semibold">{c.name}</span>
                    <span className="mt-0.5 block font-mono text-xs text-muted">{c.inStock > 0 ? `${c.inStock} in stock` : "sold out"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* In stock now (ref-236 #5): title left, quiet link right, four columns of framed cards. */}
      <section className="container-x pb-16 sm:pb-24" aria-labelledby="featured">
        <SectionHead id="featured" title="In stock now" link={{ href: "/shop", label: "All products" }} />
        {featured.length === 0 ? (
          <p className="mt-8 border border-dashed border-line-strong bg-surface p-8 text-center text-text-2">
            Products are being added. Please check back soon, or message us to ask about an item.
          </p>
        ) : (
          <ul className="reveal mt-8 grid grid-cols-2 gap-3 sm:mt-14 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {/* Whole rows at every width: up to six on phones and tablets, eight on desktop. */}
            {featured.map((p, i) => <li key={p.id} className={i >= 6 ? "max-lg:hidden" : i >= 4 && featured.length < 6 ? "md:max-lg:hidden" : undefined}><ProductCard product={p} /></li>)}
          </ul>
        )}
      </section>

      {/* The offer (ref-236 #4): one product large, its hallmark (SKU), the struck price, the real % and the end. */}
      {deal && (
        <Until at={deal.saleEndsAt}>
        <section className="container-x pb-16 sm:pb-24" aria-label="On offer">
          <div className="reveal grid bg-raised md:grid-cols-[minmax(0,0.43fr)_minmax(0,0.57fr)] lg:grid-cols-2">
            <Link href={`/product/${deal.slug}`} className="block bg-[var(--stage)]" tabIndex={-1} aria-hidden="true">
              {deal.image
                // eslint-disable-next-line @next/next/no-img-element -- owner-supplied remote URL; size reserved by the aspect box
                ? <img src={optimizeImageUrl(deal.image.url, 900)} alt="" width={700} height={840} loading="lazy" decoding="async" className="aspect-[5/6] h-full w-full object-contain p-10" />
                : <div className="aspect-[5/6]"><NoPhoto categoryName={deal.categoryName} categorySlug={deal.categorySlug} /></div>}
            </Link>
            <div className="flex flex-col items-start justify-center gap-6 px-6 py-10 sm:px-12 lg:gap-7 lg:px-20">
              <p className="font-mono text-xs uppercase tracking-[0.06em] text-muted">{deal.sku ?? deal.categoryName ?? "Offer"}</p>
              <h2 id="deal" className="text-[2rem] leading-none tracking-[-0.03em] sm:text-[2.75rem] lg:text-[3.5rem]">{deal.name}</h2>
              {deal.description && <p className="max-w-[31rem] leading-relaxed text-text-2">{markdownToText(deal.description, 150)}</p>}
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono" data-testid="offer-price">
                <span className="text-[1.75rem] font-medium tracking-[-0.02em]"><span className="sr-only">Now </span>{formatPKR(deal.salePrice!)}</span>
                <span className="text-sm text-muted line-through"><span className="sr-only">was </span>{formatPKR(deal.price)}</span>
                <span className="text-sm font-semibold text-accent" data-testid="percent-off">−{Math.round(((deal.price - deal.salePrice!) / deal.price) * 100)}%</span>
              </p>
              {deal.saleEndsAt !== null && deal.saleCountdown && <SaleTimer endsAt={deal.saleEndsAt} />}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
                <Link href={`/product/${deal.slug}`} className="btn btn-primary !min-h-12 px-7">See the offer</Link>
                {offers.length > 1 && <Link href="/shop" className="text-sm font-semibold underline underline-offset-4">{offers.length - 1} more on offer in the shop</Link>}
              </div>
            </div>
          </div>
        </section>
        </Until>
      )}

      <RecentlyViewed />

      {/* Repairs (ref-241 #10 in the one dark band): the photo, then four steps split by hairlines; each says who acts and
          shows the light of that moment: amber while it waits for you, green once approved. */}
      <section className="bg-ink py-16 text-on-dark sm:py-24" aria-labelledby="repair">
        <div className="container-x">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
            <div>
              <h2 id="repair" className="section-title max-w-[16ch] !text-[2rem] text-white sm:!text-[3rem]">A repair waits for your yes.</h2>
              <p className="mt-5 max-w-[30rem] leading-relaxed text-on-dark-2">We tell you the fault and the price first. Each repair has a status light: it stays amber until you approve, and only then does the work start.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/repairs" className="btn btn-light !min-h-12 px-7">Get a repair quote</Link>
                <Link href="/track" className="btn btn-glass !min-h-12 px-6">Check a repair</Link>
              </div>
            </div>
            <div className="relative aspect-[3/2] overflow-hidden">
              <Image src={repairHands} alt="Hands opening a phone on a repair mat" fill sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" placeholder="blur" />
            </div>
          </div>
          <ol className="reveal mt-14 grid gap-10 sm:mt-16 md:grid-cols-2 md:gap-y-12 lg:grid-cols-4 lg:gap-0">
            {STEPS.map((s, i) => (
              <li key={s.t} className="flex flex-col border-l border-white/15 pl-6 lg:pr-6 lg:[&:first-child]:border-l-0 lg:[&:first-child]:pl-0">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.15em] text-on-dark-2">Step {String(i + 1).padStart(2, "0")}</p>
                <p className="mt-3 text-[1.0625rem] font-semibold leading-snug text-white">{s.t}</p>
                <p className="mt-2 text-sm leading-[1.6] text-on-dark-2">{s.d}</p>
                <p className="mt-auto flex items-center gap-2.5 pt-4 font-mono text-xs uppercase tracking-[0.06em] text-on-dark-2">
                  <span aria-hidden="true" className="lamp !shadow-[0_0_0_2px_#121412,0_0_0_3px_rgb(238_240_236/0.25)]" data-state={s.lamp === "wait" ? undefined : s.lamp} />
                  {s.who}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Delivery and payment (ref-241 #12): two equal cards, each closed by a hairline note. Only what the settings say. */}
      <section className="container-x py-16 sm:py-24" aria-labelledby="money">
        <h2 id="money" className="section-title mx-auto max-w-[22ch] text-center">You know the total before you confirm.</h2>
        <div className="reveal mt-10 grid gap-3.5 sm:mt-12 md:grid-cols-2">
          <div className="flex flex-col border border-line bg-surface p-6 sm:p-7">
            <h3 className="flex items-center gap-3 text-[1.0625rem]"><span className="flex h-9 w-9 items-center justify-center bg-raised"><Icon name="truck" size={18} /></span>Delivery</h3>
            {zones.length > 0 ? (
              <ul className="mt-5 divide-y divide-line border-y border-line">
                {zones.map((z) => (
                  <li key={z.id} className="flex items-baseline justify-between gap-4 py-3">
                    <span className="min-w-0">
                      <span className="block font-medium">{z.label}</span>
                      <span className="block text-sm text-muted">
                        {[z.etaDays ? `${z.etaDays[0]}–${z.etaDays[1]} days` : null, z.codAvailable ? "cash on delivery" : null].filter(Boolean).join(", ")}
                      </span>
                    </span>
                    <span className="tabular flex-none font-mono font-medium">{z.fee === 0 ? "Free" : formatPKR(z.fee)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 leading-relaxed text-text-2">Enter your city at checkout. We confirm the delivery fee with you before your order is confirmed, and you can still cancel then.</p>
            )}
            <p className="mt-auto border-t border-line pt-4 text-sm leading-relaxed text-muted [margin-top:max(1.25rem,auto)]">If we cannot confirm a rate for your city automatically, we tell you before the order is confirmed.</p>
          </div>
          <div className="flex flex-col border border-line bg-surface p-6 sm:p-7">
            <h3 className="flex items-center gap-3 text-[1.0625rem]"><span className="flex h-9 w-9 items-center justify-center bg-raised"><Icon name="shield" size={18} /></span>Paying</h3>
            {payWays.length > 0 ? (
              <ul className="mt-5 space-y-3">
                {payWays.map((w) => (
                  <li key={w} className="flex items-center gap-3 font-medium"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-pale text-ok"><Icon name="check" size={13} /></span>{w}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 leading-relaxed text-text-2">Payment options are shown at checkout.</p>
            )}
            <p className="mt-auto border-t border-line pt-4 text-sm leading-relaxed text-muted [margin-top:max(1.25rem,auto)]">Prices are in Pakistani rupees. The delivery fee is added and shown before you&nbsp;confirm.</p>
          </div>
        </div>
      </section>

      {/* Real customer reviews, only when they exist */}
      {reviews.length > 0 && (
        <section className="container-x pb-16 sm:pb-24" aria-labelledby="reviews">
          <SectionHead id="reviews" title="From people who bought here" />
          <ul className="reveal mt-8 grid gap-4 md:grid-cols-3">
            {reviews.map((r) => (
              <li key={r.id} className="flex flex-col border border-line bg-surface p-5">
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
        <section className="container-x pb-16 sm:pb-24" aria-labelledby="guides">
          <SectionHead id="guides" title="Before you buy" link={{ href: "/blog", label: "All guides" }} />
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {guides.map((g) => (
              <li key={g.id}>
                <Link href={`/blog/${g.slug}`} className="group grid gap-1 py-5 md:grid-cols-[1fr_1.4fr_auto] md:items-baseline md:gap-8">
                  <span className="text-lg font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{g.title}</span>
                  {g.excerpt ? <span className="line-clamp-2 text-[0.9375rem] text-text-2">{g.excerpt}</span> : <span />}
                  <span className="hidden text-muted transition-transform group-hover:translate-x-0.5 md:inline-flex"><Icon name="arrow" size={18} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Final call (ref-227 #11): a full-width photo, the practical facts on top, the last line and the ways to reach us. */}
      <section className="relative isolate -mb-24 flex bg-ink min-h-[560px] flex-col justify-between overflow-hidden text-white sm:min-h-[640px]" aria-labelledby="visit">
        <Image src={repairBench} alt="" fill sizes="100vw" className="-z-20 object-cover" placeholder="blur" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(18_20_18/0.82),rgb(18_20_18/0.45)_55%,rgb(18_20_18/0.2))]" />
        <div className="container-x flex flex-col gap-6 pt-14 text-sm sm:flex-row sm:gap-[72px] sm:pt-20">
          <div><p className="font-semibold text-white">{store.address ?? "Kamoki, Punjab"}</p>{store.mapsUrl && <a href={store.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-white/75 underline underline-offset-4 hover:text-white">Directions</a>}</div>
          {store.openingHours && <div><p className="font-semibold text-white">Open</p><p className="mt-1 text-white/75">{store.openingHours}</p></div>}
        </div>
        <div className="container-x pb-14 pt-16 sm:pb-16">
          <h2 id="visit" className="max-w-[13ch] text-[2.5rem] leading-[0.95] text-white sm:text-[4.5rem] lg:text-[6rem] lg:leading-[0.9]">Bring it in, or send us a message.</h2>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-7">
            {wa
              ? <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-light !min-h-[52px] px-7"><WhatsAppMark size={20} />Message us on WhatsApp</a>
              : <Link href="/contact" className="btn btn-light !min-h-[52px] px-7">Contact the shop</Link>}
            <Link href="/repairs" className="inline-flex min-h-11 items-center font-semibold underline decoration-1 underline-offset-[3px]">Or get a repair quote online</Link>
          </div>
        </div>
      </section>
    </>
  );
}
