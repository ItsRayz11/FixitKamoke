import Image from "next/image";
import { BannerSlider, type Slide } from "@/components/home/banner-slider";
import { RepairJourney } from "@/components/repairs/repair-journey";
import { kindVisual } from "@/lib/domain/kind-visuals";
import { FAULTS } from "@/lib/domain/repair-faults";
import Link from "next/link";
import { optimizeImageUrl } from "@/lib/domain/images";
import { collapseFinishes, listPreviews, listProducts, popularCategories, shelfPrices } from "@/lib/catalog";
import { lowestPrice, offerFacts } from "@/lib/domain/shelf";
import { PreviewGrid } from "@/components/product/preview-grid";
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
import { markdownToText, withoutTitle } from "@/lib/markdown";
import { CategoryIcon } from "@/components/home/category-icon";
import { businessJsonLd } from "@/lib/business-jsonld";
import { Readout, readingsFor } from "@/components/ui/readout";
import { Icon, WhatsAppMark } from "@/components/ui/icon";
import { SaleTimer } from "@/components/ui/sale-timer";
import { Until } from "@/components/ui/until";
import { SampleTag } from "@/components/product/sample-tag";
import { NoPhoto } from "@/components/product/no-photo";
import repairBench from "../../../public/images/repair-bench.jpg";

// Cached for everyone (ISR), refreshed at most every 15 minutes and at once after admin changes (refreshStorefront).
export const revalidate = 900;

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
  const [categories, featuredRaw, reviews, guides, shipping, store, pay, shelf] = await Promise.all([
    popularCategories(8),
    listProducts({ inStock: true, limit: 100 }),
    latestApprovedReviews(db, 3),
    listPublishedPosts(3),
    getShippingConfig(db),
    getStore(),
    getPaymentOptions(db),
    shelfPrices(),
  ]);
  // Show the original browsing sections even before the first purchasable product is ready.
  const previews = featuredRaw.length ? [] : await listPreviews();
  const browseCategories = categories.length ? categories : Array.from(
    new Map(previews.flatMap(({ categoryName, categorySlug }) => categoryName && categorySlug
      ? [[categorySlug, { id: categorySlug, name: categoryName, slug: categorySlug, inStock: null }] as const]
      : [])).values(),
  ).slice(0, 8);
  const collapsed = collapseFinishes(featuredRaw);
  // Only products whose sale price is genuinely in force right now. The first gets the large block; the list skips it.
  const offers = collapsed.filter((p) => p.salePrice !== null);
  const deal = offers[0] ?? null;
  // Products with a photo lead; the order inside each group stays newest first.
  const pool = collapsed.filter((p) => p.id !== deal?.id);
  const rest = [...pool.filter((p) => p.image), ...pool.filter((p) => !p.image)].slice(0, 8);
  // Whole rows only: 4 a row on desktop (2 on phones), so a lone card never hangs on a last row.
  const featured = rest.length >= 4 ? rest.slice(0, rest.length - (rest.length % 4)) : rest;
  const shelfNow = shelf.map((p) => p.salePrice ?? p.price);

  // Quick ways in, each shown only when it leads to something in stock.
  const budgets = [1000, 2500, 5000].filter((max, i, all) => {
    const count = shelfNow.filter((p) => p <= max).length;
    return count > 0 && (i === 0 || count > shelfNow.filter((p) => p <= all[i - 1]).length);
  });
  const phones = ["iPhone", "Samsung", "Infinix", "Tecno", "Redmi", "Oppo", "Vivo", "Realme"]
    .filter((b) => collapsed.some((p) => p.compatibleDevices.some((d) => d.toLowerCase().includes(b.toLowerCase())))).slice(0, 4);

  // Banners: the kinds on the shelf today with their real lowest price, repairs second (half of what the shop does), offers last.
  const kinds: Slide[] = categories.flatMap((c) => {
    const v = kindVisual(c.name, c.slug);
    const low = lowestPrice(shelf, c.slug);
    return v && low ? [{ id: c.slug, label: c.name, title: v.title, text: v.text, href: `/category/${c.slug}`, cta: `Shop ${c.name.toLowerCase()}`, image: v.banner, ground: v.ground, dark: v.dark, reading: `from ${formatPKR(low.price)}`, exactUntil: low.until }] : [];
  }).slice(0, 4);
  const repairSlide: Slide = { id: "repair", label: "Phone repair", title: "Phone repairs.", text: "Tell us what went wrong. Approve the price before we start.", href: "/repairs", cta: "Start a repair", image: "repair", ground: "#111727", dark: true, reading: null };
  const sale = offerFacts(shelf);
  const offerSlide: Slide[] = sale.count > 1
    ? [{ id: "offers", label: "On offer", title: `${sale.count} prices down.`, laterTitle: "Prices are down.", text: "Lower prices on things in stock right now. The old price stays beside the new one.", href: "/shop?sale=1&stock=1", cta: "See the offers", image: "offers", ground: "#84bfff", dark: false, reading: sale.cut ? `up to \u2212${sale.cut}%` : null, exactUntil: sale.exactUntil, overAt: sale.overAt }]
    : [];
  const intro: Slide = { id: "browse", label: "Accessories", title: "Turn it up.", text: "Headphones, earbuds and speakers for your phone.", href: "/shop", cta: "Browse accessories", image: "audio", ground: "#fecc06", dark: false, reading: null };
  const slides: Slide[] = [kinds[0] ?? intro, repairSlide, ...kinds.slice(1), ...offerSlide];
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

      <BannerSlider slides={slides} />
      {/* What the shop is, in one line, then its two halves: buy something, or have a phone fixed. */}
      <section className="container-x pb-16 pt-12 sm:pb-24 sm:pt-20" aria-labelledby="hero-title">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end lg:gap-14">
          <h1 id="hero-title" className="max-w-[13ch] text-[2.75rem] leading-[0.94] sm:text-[4rem] lg:text-[5rem]">
            {store.heroTitle ?? "Know what you plug in."}
          </h1>
          <div>
            <p className="max-w-[33rem] text-[1.0625rem] leading-relaxed text-text-2 sm:text-lg">
              {store.heroSubtitle ?? "Phone accessories and repairs in Kamoki. Find the right fit for your phone or ask for a repair estimate."}
            </p>
            <ul className="mt-5 flex flex-wrap gap-x-7 gap-y-2.5 text-sm font-medium text-text-2">
              {facts.map((f) => <li key={f} className="flex items-center gap-2.5"><span aria-hidden="true" className="lamp" data-state="ok" />{f}</li>)}
            </ul>
          </div>
        </div>
        <div className="reveal mt-10 grid gap-3 sm:mt-14 sm:gap-6 md:grid-cols-2">
          {[
            { id: "accessories", title: "Accessories", text: "Headphones, chargers, power banks and cables.", href: "/shop", cta: "Shop accessories", pos: "50% 30%" },
            { id: "technician", title: "Repairs", text: "Tell us the fault, approve the price, follow the work.", href: "/repairs", cta: "Get a repair quote", pos: "60% 35%" },
          ].map((d) => (
            <div key={d.id} className="door group">
              {/* eslint-disable-next-line @next/next/no-img-element -- sized in advance; the door reserves the space */}
              <img src={`/images/kinds/${d.id}.webp`} alt="" width={1000} height={1000} loading="lazy" decoding="async" style={{ objectPosition: d.pos }} />
              <div className="relative">
                <h2 className="text-[2rem] leading-none text-white sm:text-[2.75rem]">{d.title}</h2>
                <p className="mt-3 max-w-[26rem] leading-relaxed text-white/85">{d.text}</p>
                <Link href={d.href} className="btn btn-light mt-6 !min-h-[52px] px-7 after:absolute after:inset-0 after:content-['']">{d.cta}</Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Kinds of product: a photo each, the name and a count under it. A kind with no photo keeps its icon. */}
      {browseCategories.length > 0 && (
        <section className="border-t border-line pb-16 pt-12 sm:pb-24 sm:pt-16" aria-labelledby="cats">
          <div className="container-x">
            <SectionHead id="cats" title="Shop by kind" />
            <ul className="reveal mt-8 grid grid-cols-2 gap-x-3 gap-y-7 sm:mt-10 sm:gap-6 lg:grid-cols-4">
              {browseCategories.map((c) => {
                const v = kindVisual(c.name, c.slug);
                return (
                  <li key={c.id}>
                    <Link href={c.inStock === null ? `/shop?category=${encodeURIComponent(c.slug)}` : `/category/${c.slug}`} className="group block">
                      <span className="flex aspect-square items-center justify-center overflow-hidden bg-raised">
                        {v
                          // eslint-disable-next-line @next/next/no-img-element -- sized in advance; the square reserves the space
                          ? <img src={`/images/kinds/${v.tile}.webp`} alt="" width={600} height={600} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-out)] motion-safe:group-hover:scale-[1.05]" />
                          : <CategoryIcon name={c.name} slug={c.slug} size={44} className="text-text" />}
                      </span>
                      <span className="mt-3.5 flex items-start justify-between gap-2">
                        <span>
                          <span className="block text-[0.9375rem] font-semibold leading-5 sm:text-lg sm:leading-6">{c.name}</span>
                          <span className="mt-0.5 block font-mono text-xs text-muted">{c.inStock === null ? "Browse previews" : c.inStock > 0 ? `${c.inStock} in stock` : "sold out"}</span>
                        </span>
                        <Icon name="arrow" size={18} className="mt-0.5 flex-none text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-text" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {/* In stock now (ref-236 #5): title left, quiet link right, four columns of framed cards. */}
      {previews.length > 0 && (
        <section className="container-x pb-16 sm:pb-24" aria-labelledby="previews">
          <SectionHead id="previews" title="Accessory previews" link={{ href: "/shop", label: "All products" }} />
          <PreviewGrid items={previews.slice(0, 8)} home />
        </section>
      )}
      {featured.length > 0 && (
        <section className="container-x pb-16 sm:pb-24" aria-labelledby="featured">
          <SectionHead id="featured" title="In stock now" link={{ href: "/shop", label: "All products" }} />
          {(budgets.length > 0 || phones.length > 0) && (
            <ul className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Quick ways to shop">
              {budgets.map((b) => <li key={b}><Link href={`/shop?max=${b}`} className="chip">Under {formatPKR(b)}</Link></li>)}
              {phones.map((b) => <li key={b}><Link href={`/shop?q=${b}`} className="chip">For {b}</Link></li>)}
            </ul>
          )}
          <ul className="reveal mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {/* Whole rows at every width: up to six on phones and tablets, eight on desktop. */}
            {featured.map((p, i) => <li key={p.id} className={i >= 6 ? "max-lg:hidden" : i >= 4 && featured.length < 6 ? "md:max-lg:hidden" : undefined}><ProductCard product={p} /></li>)}
          </ul>
        </section>
      )}

      {/* The offer (ref-236 #4): one product large, its hallmark (SKU), the struck price, the real % and the end. */}
      {deal && (
        <Until at={deal.saleEndsAt}>
        <section id="offer" className="container-x scroll-mt-24 pb-16 sm:pb-24" aria-label="On offer">
          <div className="reveal grid bg-raised md:grid-cols-[minmax(0,0.43fr)_minmax(0,0.57fr)] lg:grid-cols-2">
            <Link href={`/product/${deal.slug}`} className="relative block bg-[var(--stage)]" tabIndex={-1} aria-hidden="true">
              {deal.image?.sample && <SampleTag />}
              {deal.image
                // eslint-disable-next-line @next/next/no-img-element -- owner-supplied remote URL; size reserved by the aspect box
                ? <img src={optimizeImageUrl(deal.image.url, 900)} alt="" width={700} height={840} loading="lazy" decoding="async" className={`aspect-square h-full w-full md:aspect-[5/6] ${deal.image.sample ? "object-cover" : "object-contain p-10"}`} />
                : <div className="aspect-[5/6]"><NoPhoto categoryName={deal.categoryName} categorySlug={deal.categorySlug} /></div>}
            </Link>
            <div className="flex flex-col items-start justify-center gap-6 px-6 py-10 sm:px-12 lg:gap-7 lg:px-20">
              <p className="font-mono text-xs uppercase tracking-[0.06em] text-muted">{deal.sku ?? deal.categoryName ?? "Offer"}</p>
              <h2 id="deal" className="text-[2rem] leading-none tracking-[-0.03em] sm:text-[2.75rem] lg:text-[3.5rem]">{deal.name}</h2>
              {deal.description && <p className="max-w-[31rem] leading-relaxed text-text-2">{markdownToText(withoutTitle(deal.description, deal.name), 150)}</p>}
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono" data-testid="offer-price">
                <span className="text-[1.75rem] font-medium tracking-[-0.02em]"><span className="sr-only">Now </span>{formatPKR(deal.salePrice!)}</span>
                <span className="text-sm text-muted line-through"><span className="sr-only">was </span>{formatPKR(deal.price)}</span>
                <span className="text-sm font-semibold text-accent" data-testid="percent-off">−{Math.round(((deal.price - deal.salePrice!) / deal.price) * 100)}%</span>
              </p>
              {readingsFor(deal).length > 0 && <Readout readings={readingsFor(deal)} roll className="w-full max-w-md" />}
              {deal.saleEndsAt !== null && deal.saleCountdown && <SaleTimer endsAt={deal.saleEndsAt} />}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
                <Link href={`/product/${deal.slug}`} className="btn btn-primary !min-h-12 px-7">See the offer</Link>
                {sale.count > 1 && <Link href="/shop?sale=1&stock=1" className="text-sm font-semibold underline underline-offset-4">{sale.count - 1} more on offer in the shop</Link>}
              </div>
            </div>
          </div>
        </section>
        </Until>
      )}

      <RecentlyViewed />

      {/* Repairs, the shop's other half, in the one dark band: pick the fault, then see the whole job from message to collection.
          The line fills and each light comes on in turn as the steps arrive; amber is the moment that waits for the customer. */}
      <section className="bg-ink py-16 text-on-dark sm:py-24" aria-labelledby="repair">
        <div className="container-x">
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="relative aspect-[4/3] overflow-hidden lg:aspect-auto lg:min-h-[480px]">
              {/* eslint-disable-next-line @next/next/no-img-element -- sized in advance; the box reserves the space */}
              <img src="/images/kinds/bench.webp" alt="Hands opening a phone with a fine tool" width={1000} height={1000} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            </div>
            <div className="flex flex-col justify-center">
              <h2 id="repair" className="section-title max-w-[16ch] !text-[2rem] text-white sm:!text-[3rem]">A repair waits for your yes.</h2>
              <p className="mt-5 max-w-[32rem] leading-relaxed text-on-dark-2">We tell you the fault and the price first. The light on your repair stays amber until you approve, and only then does the work start.</p>
              <h3 className="mt-9 text-[1.0625rem] text-white">What is wrong with your phone?</h3>
              <ul className="mt-3 grid grid-cols-1 border-t border-white/15 sm:grid-cols-2 sm:gap-x-8">
                {FAULTS.map((f) => (
                  <li key={f.id} className="border-b border-white/15">
                    <Link href={`/repairs?fault=${f.id}#req`} className="group flex min-h-12 items-center justify-between gap-3 font-medium text-on-dark transition-colors hover:text-white">
                      {f.label}<Icon name="arrow" size={16} className="text-on-dark-2 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-white" />
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/repairs" className="btn btn-light !min-h-12 px-7">Get a repair quote</Link>
                <Link href="/repairs/track" className="btn btn-glass !min-h-12 px-6">Check a repair</Link>
              </div>
            </div>
          </div>
          <div className="mt-14 sm:mt-20"><RepairJourney dark /></div>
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
