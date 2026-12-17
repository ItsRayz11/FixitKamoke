import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listCategories, listProducts } from "@/lib/catalog";
import { TrackView } from "@/components/analytics/track-view";
import { ProductCard } from "@/components/product/product-card";
import { site } from "@/config/site";

// Cached for everyone (ISR), refreshed at most every 15 minutes and at once after admin changes (refreshStorefront).
export const revalidate = 900;
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = (await listCategories()).find((x) => x.slug === slug);
  if (!c) return { title: "Category not found" };
  return { title: c.name, description: c.description ?? `Shop ${c.name} at Fixit with PKR prices and clear stock.`, alternates: { canonical: `/category/${c.slug}` } };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = (await listCategories()).find((x) => x.slug === slug);
  if (!cat) notFound();
  const products = await listProducts({ category: slug, limit: 100, collapse: true });
  const jsonLd = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: site.baseUrl },
      { "@type": "ListItem", position: 2, name: "Shop", item: `${site.baseUrl}/shop` },
      { "@type": "ListItem", position: 3, name: cat.name, item: `${site.baseUrl}/category/${cat.slug}` },
    ],
  };
  return (
    <div className="container-x pb-6 sm:pb-8">
      <TrackView event="listing_view" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="pt-4 text-sm text-muted sm:pt-8"><Link href="/shop" className="underline-offset-4 hover:text-text hover:underline">Shop</Link> <span aria-hidden="true">/</span> <span aria-current="page">{cat.name}</span></nav>
      <div className="mt-3 flex flex-col gap-4 border-b border-line pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-start gap-3">
          <h1 className="text-[2.5rem] leading-[0.9] sm:text-[4rem] lg:text-[5rem]"><span className="block max-w-[14ch]">{cat.name}</span></h1>
          <span className="font-mono text-sm font-normal text-muted max-sm:hidden" aria-hidden="true">({String(products.length).padStart(2, "0")})</span>
        </div>
        <div className="max-w-[22rem] lg:pb-1">
          {cat.description && <p className="text-text-2">{cat.description}</p>}
          <Link href={`/shop?category=${cat.slug}`} className="mt-2 inline-flex min-h-11 items-center font-semibold underline decoration-1 underline-offset-[3px]">Filter and sort these</Link>
        </div>
      </div>
      {products.length === 0 ? (
        <p className="mt-8 border border-dashed border-line-strong bg-surface p-10 text-center text-muted">No products in this category yet.</p>
      ) : (
        <ul className="reveal mt-8 grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">{products.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}</ul>
      )}
    </div>
  );
}
