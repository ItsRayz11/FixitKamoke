import { unstable_cache } from "next/cache";
import type { Metadata } from "next";
import Link from "next/link";
import { PreviewGrid } from "@/components/product/preview-grid";
import { listPreviews, listCategories, listProducts, type ProductFilter } from "@/lib/catalog";
import { TrackView } from "@/components/analytics/track-view";
import { ProductCard } from "@/components/product/product-card";
import { Sheet } from "@/components/ui/sheet";

// Only cache the standard shelf. Never create an unbounded cache of search terms.
const defaultShelf = unstable_cache(
  () => Promise.all([listCategories(), listProducts({ sort: "newest", collapse: true }), listPreviews()]),
  ["standard-shelf-v2", process.env.NEXT_PUBLIC_DEMO_MODE ?? "live"],
  { revalidate: 300 },
);
export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  const filtered = Object.keys(sp).length > 0;
  return {
    title: "Shop",
    description: "Browse phone chargers, cables, cases, protection and more with PKR prices.",
    alternates: { canonical: "/shop" },
    // Search and filter result pages are thin duplicates of /shop, so they stay out of search results.
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const num = (v: string) => (v.trim() !== "" && Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.floor(Number(v)) : undefined);

export default async function ShopPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 80);
  const category = one(sp.category).slice(0, 60);
  const sortRaw = one(sp.sort);
  const sort = (["newest", "price_asc", "price_desc", "name"] as const).find((s) => s === sortRaw) ?? "newest";
  const filter: ProductFilter = { q, category: category || undefined, min: num(one(sp.min)), max: num(one(sp.max)), inStock: one(sp.stock) === "1", onSale: one(sp.sale) === "1", sort, collapse: true };

  const [categories, products, previews] = Object.keys(sp).length === 0 && process.env.NODE_ENV === "production"
    ? await defaultShelf()
    : await Promise.all([listCategories(), listProducts(filter), listPreviews(filter)]);
  const active = Boolean(q || category || filter.min !== undefined || filter.max !== undefined || filter.inStock || filter.onSale);

  const input = "mt-1 h-11 w-full rounded-[var(--radius-sm)] border border-line-strong bg-surface px-3 text-sm";
  const filters = (px: string) => (
    <form action="/shop" method="get" className="space-y-4">
      <div>
        <label htmlFor={`${px}f-q`} className="text-sm font-semibold">Search</label>
        <input id={`${px}f-q`} name="q" defaultValue={q} placeholder="Name, brand or phone model" className={input} />
      </div>
      <div>
        <label htmlFor={`${px}f-cat`} className="text-sm font-semibold">Category</label>
        <select id={`${px}f-cat`} name="category" defaultValue={category} className={input}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label htmlFor={`${px}f-min`} className="text-sm font-semibold">Min (Rs.)</label><input id={`${px}f-min`} name="min" inputMode="numeric" defaultValue={one(sp.min)} className={input} /></div>
        <div><label htmlFor={`${px}f-max`} className="text-sm font-semibold">Max (Rs.)</label><input id={`${px}f-max`} name="max" inputMode="numeric" defaultValue={one(sp.max)} className={input} /></div>
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="stock" value="1" defaultChecked={filter.inStock} className="h-5 w-5" /> In stock only</label>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="sale" value="1" defaultChecked={filter.onSale} className="h-5 w-5" /> On sale only</label>
      <div>
        <label htmlFor={`${px}f-sort`} className="text-sm font-semibold">Sort by</label>
        <select id={`${px}f-sort`} name="sort" defaultValue={sort} className={input}>
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="name">Name</option>
        </select>
      </div>
      <div className="flex gap-3">
        <button className="btn btn-primary flex-1">Apply</button>
        {active && <Link href="/shop" className="inline-flex min-h-11 items-center px-3 text-sm font-semibold underline underline-offset-4">Clear</Link>}
      </div>
    </form>
  );

  return (
    <div className="container-x pb-6 sm:pb-8">
      <TrackView event="listing_view" />
      {/* Head (ref-227 #3): a big title with its count set at the top right, a short line beside it. */}
      <div className="flex flex-col gap-4 border-b border-line pb-7 pt-4 sm:pt-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-start gap-3">
          <h1 className="text-[2.5rem] leading-[0.9] sm:text-[4rem] lg:text-[5rem]">{q ? <span className="block max-w-[16ch]">Results for “{q}”</span> : "Shop"}</h1>
          <span className="font-mono text-sm font-normal text-muted max-sm:hidden" aria-hidden="true">({String(products.length + previews.length).padStart(2, "0")})</span>
        </div>
        <form action="/shop" className="flex w-full gap-2 lg:hidden" role="search">
          <input name="q" defaultValue={q} aria-label="Phone model or accessory" placeholder="Phone model or accessory" className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3" />
          {category && <input type="hidden" name="category" value={category} />}
          <button className="btn btn-primary">Search</button>
        </form>
      </div>
      {categories.length > 0 && (
        <nav aria-label="Categories" className="-mx-4 mt-5 overflow-x-auto px-4 pb-1">
          <ul className="flex gap-2">
            <li><Link href="/shop" aria-current={!category ? "page" : undefined} className="chip">All</Link></li>
            {categories.map((c) => (
              <li key={c.id}><Link href={`/shop?category=${c.slug}`} aria-current={category === c.slug ? "page" : undefined} className="chip">{c.name}</Link></li>
            ))}
          </ul>
        </nav>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Phones and tablets: filters open in an accessible bottom drawer. Desktop: always-visible sidebar. */}
        <div className="lg:hidden">
          <Sheet title="Filters and sorting" triggerClassName="btn btn-ti w-full !justify-between" trigger={<>Filters &amp; sorting{active && <span className="inline-flex items-center gap-2 text-xs font-medium text-muted"><span aria-hidden="true" className="lamp" />on</span>}</>}>
            {filters("m-")}
          </Sheet>
        </div>
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-24 border border-line bg-surface p-5">{filters("d-")}</div>
        </aside>
        <section aria-label="Products">
          <p className="font-mono text-xs text-muted" aria-live="polite">{products.length + previews.length} item{products.length + previews.length === 1 ? "" : "s"}</p>
          {products.length === 0 && previews.length ? null : products.length === 0 ? (
            <div className="mt-4 border border-dashed border-line-strong bg-surface p-10 text-center">
              <p className="font-semibold">{active ? "No products match your search." : "No products have been added yet."}</p>
              {active && <p className="mt-1 text-sm text-muted">Try a shorter search, or clear the filters.</p>}
              {active && <Link href="/shop" className="btn btn-ti mt-5">Clear all filters</Link>}
            </div>
          ) : (
            <ul className="mt-3 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
              {products.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
            </ul>
          )}
          <PreviewGrid items={previews} />
        </section>
      </div>
    </div>
  );
}
