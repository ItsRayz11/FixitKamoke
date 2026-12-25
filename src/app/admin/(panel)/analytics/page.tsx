import { financePermsOf } from "@/lib/finance/perms";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { demand, repairDemand } from "@/lib/admin/demand";
import { requireAdmin } from "@/lib/auth/session";
import { getDashboardStats, getFunnelReport, type FunnelRow } from "@/lib/admin/stats";

export const dynamic = "force-dynamic";

/** Below this many events a ratio is shown as "not enough data" rather than a number that looks meaningful. */
const MIN_SAMPLE = 30;

const total = (r?: FunnelRow) => (r ? r.mobile + r.desktop + r.unknown : 0);
function ratio(num: number, den: number): string {
  if (den < MIN_SAMPLE) return den === 0 ? "No data yet" : `Not enough data (${den} so far)`;
  return `${((num / den) * 100).toFixed(1)}%`;
}

export default async function Analytics() {
  const admin = await requireAdmin("manager");
  const perms = await financePermsOf(admin);
  const showProfit = admin.role === "owner" || (perms.includes("finance_view") && perms.includes("finance_costs"));
  const [f, s] = await Promise.all([getFunnelReport(), getDashboardStats()]);
  const db = await getDb();
  const [catalog, repairs] = await Promise.all([demand(db), repairDemand(db)]);
  const products = catalog.filter(p => p.recent || p.previous || p.waiting);
  const get = (n: string) => f[n];

  const steps: { label: string; num: string; den: string }[] = [
    { label: "Listing to product page", num: "product_click", den: "listing_view" },
    { label: "Product page to add-to-cart", num: "add_to_cart", den: "product_view" },
    { label: "Cart to checkout started", num: "checkout_start", den: "cart_view" },
    { label: "Checkout started to order placed", num: "order_placed", den: "checkout_start" },
    { label: "Repair page to repair request", num: "repair_submitted", den: "repair_start" },
  ];
  const side = (n: string, d: string, dev: "mobile" | "desktop") => ["order_placed", "repair_submitted"].includes(n) ? "Unavailable" : ratio(get(n)?.[dev] ?? 0, get(d)?.[dev] ?? 0);

  return (
    <div>
      <h1 className="text-[1.75rem] font-semibold sm:text-[2rem]">Sales and demand</h1>
      <p className="mt-3 text-sm text-muted">First confirmations · Last 30 days</p>
      <p className="font-mono text-3xl">{s.confirmed30}</p>
      <h2 className="mt-6 text-lg">Product demand</h2>
      <p className="mb-3 text-sm text-muted">Confirmed orders · Last 7 full days vs previous 7</p>
      <ul className="divide-y divide-line border border-line bg-surface">
        {products.map(p => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
            <div><Link className="font-semibold underline" href={`/admin/products/${p.id}`}>{p.name}</Link>
              <p className="text-muted">{p.delivered} delivered · {p.lost} cancelled or returned · {p.waiting} stock alerts</p>
            </div>
            <div><b>{p.recent} vs {p.previous}</b> · {!p.ready ? "Check photo" : p.stock <= 0 ? "Restock" : p.recent < 5 ? "Limited data" : p.lost ? "Review losses" : p.recent > p.previous ? "Review for promotion" : "Monitor"}</div>
          </li>
        ))}
        {!products.length && <li className="p-4">No confirmations or stock requests yet.</li>}
      </ul>
      {showProfit && <Link href="/admin/finance/reports?report=products" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold underline">Check product profitability</Link>}
      <details className="mt-3 border-b border-line">
        <summary>Repair demand · Last 30 days</summary>
        <ul className="divide-y divide-line text-sm">
          {repairs.map(r => <li key={r.kind} className="flex flex-wrap justify-between gap-2 py-3">
            <b>{r.kind}</b><span>{r.requests} requests · {r.approved} approved</span>
          </li>)}
          {!repairs.length && <li className="pb-3">No requests yet.</li>}
        </ul>
        <p className="mb-4 text-xs text-muted">Estimated from keywords in the reported fault.</p>
      </details>
      <details className="mt-3 text-sm text-muted"><summary>How we count</summary>
        Each order counts once per product on its first confirmation date in Pakistan. Delivery and loss counts follow those orders. Stock alerts are current. Check profit and availability before promoting.
        Funnel ratios use events over the last 30 days with at least {MIN_SAMPLE} starts. Private browsing preferences can reduce counts. Server events have no device breakdown.
      </details>
      <div className="mt-5 overflow-x-auto border border-line bg-surface">
        <table className="rtable w-full min-w-[34rem] text-left text-sm">
          <caption className="sr-only">Conversion steps</caption>
          <thead className="bg-canvas text-muted"><tr><th scope="col" className="p-3">Step</th><th scope="col" className="p-3">All screens</th><th scope="col" className="p-3">Phones</th><th scope="col" className="p-3">Larger screens</th></tr></thead>
          <tbody className="divide-y divide-line">
            {steps.map((st) => (
              <tr key={st.label}>
                <th scope="row" className="p-3 font-semibold">{st.label}</th>
                <td className="p-3" data-label="All screens">{ratio(total(get(st.num)), total(get(st.den)))}</td>
                <td className="p-3" data-label="Phones">{side(st.num, st.den, "mobile")}</td>
                <td className="p-3" data-label="Larger screens">{side(st.num, st.den, "desktop")}</td>
              </tr>
            ))}
            <tr>
              <th scope="row" className="p-3 font-semibold">Checkout form errors per checkout started</th>
              <td className="p-3" data-label="All screens">{ratio(total(get("checkout_error")), total(get("checkout_start")))}</td>
              <td className="p-3" data-label="Phones">{side("checkout_error", "checkout_start", "mobile")}</td>
              <td className="p-3" data-label="Larger screens">{side("checkout_error", "checkout_start", "desktop")}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">“Order placed” is counted on the server and has no screen size, so it only appears in the all-screens column.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="border border-line bg-surface p-4"><p className="text-sm text-muted">Cancellation rate (30 days)</p><p className="mt-1 text-2xl font-semibold">{s.cancelRate === null ? "Not enough data" : `${(s.cancelRate * 100).toFixed(1)}%`}</p></div>
        <div className="border border-line bg-surface p-4"><p className="text-sm text-muted">Repeat customers</p><p className="mt-1 text-2xl font-semibold">{s.repeatRate === null ? "Not enough data" : `${(s.repeatRate * 100).toFixed(1)}%`}</p><p className="mt-1 text-xs text-muted">Share of phone numbers with 2 or more delivered orders.</p></div>
        <div className="border border-line bg-surface p-4"><p className="text-sm text-muted">Orders, last 30 days</p><p className="mt-1 text-2xl font-semibold">{s.orders30}</p></div>
      </div>

    </div>
  );
}
