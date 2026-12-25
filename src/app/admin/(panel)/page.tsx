import Link from "next/link";
import { hasRole, requireAdmin } from "@/lib/auth/session";
import { getDashboardStats } from "@/lib/admin/stats";
import { formatPKR } from "@/lib/domain/money";

export const dynamic = "force-dynamic";

const pct = (v: number | null) => (v === null ? "Not enough data" : `${(v * 100).toFixed(1)}%`);
const rate = (a?: number, b?: number) => (b ? `${(((a ?? 0) / b) * 100).toFixed(1)}%` : "Not enough data");

/** A to-do count. Anything above zero is marked so it stands out from the counts that need nothing. */
function Attention({ label, value, href, note }: { label: string; value: number; href?: string; note?: string }) {
  const due = value > 0;
  if (!due) return null;
  const inner = (
    <div className={`h-full border bg-surface p-4 transition-colors duration-[var(--dur-fast)] ${due ? "border-line-strong" : "border-line"} ${href ? "group-hover:border-ink" : ""}`}>
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="lamp" data-state={due ? undefined : "off"} />
        <p className={`text-sm ${due ? "font-medium text-text" : "text-muted"}`}>{label}</p>
      </div>
      <p className={`tabular mt-3 font-mono text-[1.75rem] font-medium leading-none ${due ? "text-text" : "text-muted"}`}>{value}</p>
      {note && <p className="mt-2 text-xs text-muted">{note}</p>}
    </div>
  );
  return href ? <Link href={href} className="group block h-full">{inner}</Link> : inner;
}

/** One figure in the 30-day strip. Words such as "Not enough data" are shown smaller and quieter than numbers. */
function Figure({ label, value, href, note }: { label: string; value: string | number; href?: string; note?: string }) {
  const quiet = typeof value === "string" && /[a-z]{3}/i.test(value) && !value.startsWith("Rs");
  const body = (
    <>
      <p className="font-mono text-[0.6875rem] uppercase tracking-[0.06em] text-[var(--lcd-dim)]">{label}</p>
      <p className={`tabular mt-1.5 font-mono font-medium ${quiet ? "text-sm text-[var(--lcd-dim)]" : "text-xl"}`}>{value}</p>
      {note && <p className="mt-1 text-xs text-[var(--lcd-dim)]">{note}</p>}
    </>
  );
  return <div className="border-line p-4">{href ? <Link href={href} className="block underline-offset-4 hover:underline">{body}</Link> : body}</div>;
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const admin = await requireAdmin("staff");
  const manager = hasRole(admin, "manager");
  const owner = hasRole(admin, "owner");
  const sp = await searchParams;
  const s = await getDashboardStats();
  const f = s.funnel;
  return (
    <div>
      <h1 className="text-[1.75rem] font-semibold sm:text-[2rem]">Dashboard</h1>
      {sp.denied && <p role="alert" className="mt-3 rounded-[var(--radius-sm)] bg-amber-pale p-3 text-sm text-[var(--tag-ink)]">Your role does not have access to that page.</p>}
      <h2 className="mt-8 text-lg">Needs attention</h2>
      {!(s.pendingOrders || s.awaitingAdvance || s.awaitingPayment || s.readyToShip || s.lowStock.length || s.newRepairs || s.openMessages) && <p className="mt-2 text-muted">All caught up.</p>}
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4 [&>*:only-child]:col-span-full" data-testid="kpis">

        <Attention label="Pending orders" value={s.pendingOrders} href="/admin/orders?status=pending_confirmation" note="Waiting for you to confirm" />
        <Attention label="Awaiting advance" value={s.awaitingAdvance} href="/admin/orders" note="COD advances not verified" />
        <Attention label="Awaiting payment" value={s.awaitingPayment} href={owner ? "/admin/payments" : "/admin/orders"} note="Transfers and online orders" />
        <Attention label="Ready to ship" value={s.readyToShip} href="/admin/orders" note="Confirmed or being prepared" />
        <Attention label="Low stock items" value={s.lowStock.length} href={manager ? "/admin/inventory" : undefined} note="3 or fewer left" />
        <Attention label="Pending repairs" value={s.newRepairs} href="/admin/repairs?status=new" />
        <Attention label="Unread messages" value={s.openMessages} href="/admin/messages" />
      </div>

      <details className="mt-3"><summary>Quick actions</summary>
      <nav aria-label="Quick actions" className="mt-4 flex flex-wrap gap-2">
        {([["/admin/products/new", "Add product", manager], ["/admin/orders?status=pending_confirmation", "View pending orders", true], ["/admin/coupons", "Create discount", manager], ["/admin/shipping", "Update shipping", manager], ["/admin/payments", "Review payments", owner]] as const).filter(([, , show]) => show).map(([href, label]) => (
          <Link key={href} href={href} className="btn btn-ti">{label}</Link>
        ))}
      </nav>

      </details>
      <h2 className="mt-8 text-lg">Last 30 days</h2>
      {/* The readout: the month's figures on the same LCD panel the storefront uses for a product's specs. */}
      <div className="dash-strip mt-3 grid grid-cols-2 overflow-hidden rounded-[10px] bg-lcd text-lcd-ink shadow-[inset_0_0_0_1px_var(--lcd-bezel),inset_0_2px_4px_rgb(29_42_28/0.12)] sm:grid-cols-3 lg:grid-cols-6">
        <Figure label="Confirmed orders" value={s.confirmed30} note={`${s.orders30} placed · ${s.delivered30} delivered`} />
        <Figure label="Delivered value" value={formatPKR(s.revenue30)} note="Gross, before partial refunds" />
        <Figure label="Average delivered" value={s.aov30 ? formatPKR(s.aov30) : "—"} />
        <Figure label="Cancellation rate" value={pct(s.cancelRate)} />
        <Figure label="Repeat customers" value={pct(s.repeatRate)} note="2+ delivered orders · all time" />
        <Figure label="Emails waiting" value={s.outboxPending} href={owner ? "/admin/email" : undefined} />
      </div>

      <section className="mt-8 border border-line bg-surface p-4 sm:p-5" aria-labelledby="chart-h">
        <h2 id="chart-h" className="font-bold">Orders, last 14 days</h2>
        <OrdersChart days={s.ordersByDay} />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="border border-line bg-surface p-4 sm:p-5" aria-labelledby="low">
          <h2 id="low" className="font-bold">Low or no stock</h2>
          {s.lowStock.length === 0 ? <p className="mt-2 text-sm text-muted">Nothing is running low.</p> : (
            <ul className="mt-2 divide-y divide-line text-sm">
              {s.lowStock.map((p) => <li key={p.id} className="flex justify-between py-2"><Link className="underline-offset-4 hover:underline" href={`/admin/products/${p.id}`}>{p.name}</Link><span className={`inline-flex items-center gap-2 font-mono text-[0.8125rem] ${p.stock === 0 ? "font-semibold text-danger" : "text-text"}`}><span aria-hidden="true" className="lamp !h-[5px] !w-4" data-state={p.stock === 0 ? "bad" : undefined} />{p.stock} left</span></li>)}
            </ul>
          )}
        </section>
        <section className="border border-line bg-surface p-4 sm:p-5" aria-labelledby="funnel">
          <h2 id="funnel" className="font-bold">Shopping funnel (30 days)</h2>
          <dl className="mt-2 space-y-1 text-sm">
            <div className="flex justify-between"><dt>Product views</dt><dd className="font-mono">{f.product_view ?? 0}</dd></div>
            <div className="flex justify-between"><dt>Added to cart</dt><dd className="font-mono">{f.add_to_cart ?? 0} <span className="text-muted">({rate(f.add_to_cart, f.product_view)} of views)</span></dd></div>
            <div className="flex justify-between"><dt>Started checkout</dt><dd className="font-mono">{f.checkout_start ?? 0} <span className="text-muted">({rate(f.checkout_start, f.add_to_cart)} of carts)</span></dd></div>
            <div className="flex justify-between"><dt>Orders placed</dt><dd className="font-mono">{f.order_placed ?? 0} <span className="text-muted">({rate(f.order_placed, f.checkout_start)} of checkouts)</span></dd></div>
            <div className="flex justify-between"><dt>Repair requests</dt><dd className="font-mono">{f.repair_submitted ?? 0}</dd></div>
            <div className="flex justify-between"><dt>Email sign-ups</dt><dd className="font-mono">{f.newsletter_signup ?? 0}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-muted">Counts only. No personal data is stored in these events.</p>
        </section>
      </div>
    </div>
  );
}

/** Real order counts per day. With no orders at all it says so instead of drawing an empty chart. */
function OrdersChart({ days }: { days: { day: string; count: number }[] }) {
  const total = days.reduce((n, d) => n + d.count, 0);
  if (total === 0) return <p className="mt-2 text-sm text-muted">No orders in the last 14 days yet.</p>;
  const max = Math.max(...days.map((d) => d.count));
  const label = (d: string) => new Date(`${d}T00:00:00+05:00`).toLocaleDateString("en-PK", { day: "numeric", month: "short", timeZone: "Asia/Karachi" });
  return (
    <>
      <p className="mt-1 text-sm text-muted">{total} order{total === 1 ? "" : "s"} in 14 days. Busiest day: {max}.</p>
      <div role="img" aria-label={`Orders per day for the last 14 days: ${days.map((d) => `${label(d.day)} ${d.count}`).join(", ")}`} className="mt-3 flex h-32 items-end gap-1">
        {days.map((d) => (
          <div key={d.day} className="flex h-full min-w-0 flex-1 flex-col justify-end" title={`${label(d.day)}: ${d.count}`}>
            <div className={`w-full rounded-t ${d.count ? "bg-ink" : "bg-line"}`} style={{ height: d.count ? `${Math.max(6, Math.round((d.count / max) * 100))}%` : "3px" }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted" aria-hidden="true"><span>{label(days[0].day)}</span><span>{label(days[days.length - 1].day)}</span></div>
    </>
  );
}
