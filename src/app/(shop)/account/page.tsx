import type { Metadata } from "next";
import Link from "next/link";
import { requireCustomer } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { AccountNav } from "@/components/account/account-nav";
import { formatPKR } from "@/lib/domain/money";
import { STATUS_LABEL, orderLamp } from "@/lib/orders/lookup";
import { StatusLamp } from "@/components/ui/status-lamp";
import { fmtDate } from "@/components/admin/ui";
import { reorderAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const me = await requireCustomer();
  // Only orders placed while signed in to this account. Guest orders are never matched by phone or email, so nobody can read someone else's.
  const orders = await (await getDb()).query<{ order_number: string; status: string; total: number; created_at: string; items: number }>(
    `select o.order_number, o.status, o.total, o.created_at, (select coalesce(sum(quantity),0)::int from order_items i where i.order_id = o.id) as items
     from orders o where o.customer_id = $1 order by o.created_at desc limit 100`, [me.id]);
  return (
    <>
      <AccountNav name={me.name} current="/account" />
      <h1 className="text-[1.75rem] font-semibold leading-tight">Your orders</h1>
      {orders.length === 0 ? (
        <div className="mt-5 rounded-[var(--radius-lg)] border border-dashed border-line bg-surface p-8 text-center">
          <p className="text-text-2">No orders on this account yet. Orders placed while signed in appear here.</p>
          <Link href="/shop" className="btn btn-primary mt-5">Start shopping</Link>
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-line overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface">
          {orders.map((o) => (
            <li key={o.order_number} className="grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-6 sm:p-5">
              <div className="min-w-0">
                <Link href={`/account/orders/${o.order_number}`} className="tabular font-semibold hover:text-accent">{o.order_number}</Link>
                <p className="mt-0.5 text-sm text-muted">{fmtDate(o.created_at)}, {o.items} item{o.items === 1 ? "" : "s"}</p>
              </div>
              <div className="flex items-center justify-between gap-4 sm:block sm:text-right">
                <p className="tabular font-semibold">{formatPKR(o.total)}</p>
                <p className="mt-1"><StatusLamp state={orderLamp(o.status)} className="text-sm !font-medium">{STATUS_LABEL[o.status] ?? o.status}</StatusLamp></p>
              </div>
              <div className="flex gap-2">
                <form action={reorderAction}><input type="hidden" name="order" value={o.order_number} /><button className="btn btn-ti">Order again</button></form>
                <Link href={`/account/orders/${o.order_number}`} className="btn btn-ti">View details</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
