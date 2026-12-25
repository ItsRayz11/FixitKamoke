import { displayName } from "@/lib/domain/display";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { Banner, Pill, td, tdNum, th, thNum } from "@/components/admin/ui";
import { optimizeImageUrl } from "@/lib/domain/images";
import { formatPKR } from "@/lib/domain/money";
import { saleNowSql } from "@/lib/domain/sale";

export const dynamic = "force-dynamic";

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<{ q?: string; ok?: string; error?: string }> }) {
  await requireAdmin("manager");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const rows = await (await getDb()).query<{ id: string; name: string; price: number; sale_price: number | null; stock: number; published: boolean; archived: boolean; sku: string | null; variant_label: string | null; image_url: string | null }>(
    // Only a sale price that is in force now; a scheduled or ended sale is not the price customers pay.
    `select id, name, price, ${saleNowSql("")} as sale_price, stock, published, archived, sku, variant_label,
       (select url from product_images i where i.product_id = products.id and i.kind = 'photo' and i.url like 'https://%' order by sort_order limit 1) as image_url
     from products where ($1 = '' or name ilike '%' || $1 || '%' or variant_label ilike '%' || $1 || '%' or sku ilike '%' || $1 || '%') order by created_at desc limit 200`, [q]);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[1.75rem] font-semibold sm:text-[2rem]">Products</h1>
        <Link href="/admin/products/new" className="btn btn-primary">Add product</Link>
      </div>
      <form className="mt-4"><label htmlFor="q" className="sr-only">Search products</label><input id="q" name="q" defaultValue={q} placeholder="Search name or SKU" className="h-11 w-full max-w-sm rounded-[var(--radius-sm)] border border-line bg-surface px-3 text-sm" /></form>
      <div className="mt-4"><Banner ok={sp.ok} error={sp.error} /></div>
      <div className="overflow-x-auto border border-line bg-surface">
        <table className="w-full">
          <thead className="border-b border-line"><tr><th className={th}>Name</th><th className={th}>SKU</th><th className={thNum}>Price</th><th className={thNum}>Stock</th><th className={th}>Status</th></tr></thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 && <tr><td className={td} colSpan={5}>No products yet. Add your first product.</td></tr>}
            {rows.map((p) => (
              <tr key={p.id}>
                <td className={td}>
                  <Link className="flex items-center gap-3 font-semibold underline decoration-line-strong underline-offset-4 hover:decoration-current" href={`/admin/products/${p.id}`}>
                    <span className="stage flex h-10 w-10 flex-none items-center justify-center overflow-hidden rounded-[var(--radius-sm)]">
                      {p.image_url
                        // eslint-disable-next-line @next/next/no-img-element -- owner-supplied remote URL; fixed 40px box
                        ? <img src={optimizeImageUrl(p.image_url, 80)} alt="" width={40} height={40} loading="lazy" decoding="async" className="h-full w-full object-contain p-0.5" />
                        : <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-muted"><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.5" /><path d="m21 16-5-5-8 8" /></svg>}
                    </span>
                    <span className="min-w-0">{displayName(p.name, p.variant_label)}</span>
                    {p.published && !p.image_url && <span className="text-xs text-warn">Photo required for launch</span>}
                  </Link>
                </td>
                <td className={`${td} text-text-2`}>{p.sku ?? "—"}</td>
                <td className={tdNum}><span className="whitespace-nowrap">{formatPKR(p.sale_price ?? p.price)}{p.sale_price !== null && <span className="ml-1.5 text-xs text-muted line-through">{formatPKR(p.price)}</span>}</span></td>
                <td className={`${tdNum} ${p.stock === 0 ? "font-semibold text-danger" : p.stock <= 3 ? "font-semibold text-warn" : ""}`}>{p.stock}</td>
                <td className={td}>{p.archived ? <Pill>Archived</Pill> : p.published ? <Pill tone="ok">Active</Pill> : <Pill tone="warn">Draft</Pill>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
