import { getDb, type Queryable } from "@/lib/db";
import { displayName } from "@/lib/domain/display";

export interface DashboardStats {
  confirmed30: number;
  delivered30: number;
  pendingOrders: number;
  orders30: number;
  revenue30: number;
  aov30: number;
  newRepairs: number;
  openMessages: number;
  /** Active orders paid by transfer, wallet or online whose money has not been confirmed. */
  awaitingPayment: number;
  /** Active cash-on-delivery orders whose advance has not been verified yet. */
  awaitingAdvance: number;
  todayOrders: number;
  /** Confirmed, being prepared or packed: waiting to be sent. */
  readyToShip: number;
  /** Orders placed on each of the last 14 days (Pakistan time), oldest first. */
  ordersByDay: { day: string; count: number }[];
  lowStock: { name: string; stock: number; id: string }[];
  outboxPending: number;
  repeatRate: number | null;
  cancelRate: number | null;
  funnel: Record<string, number>;
}

const n = (v: unknown) => Number(v ?? 0);

/** The three queues that need a human, for the badges in the admin navigation. */
export async function getAttentionCounts(): Promise<{ orders: number; repairs: number; messages: number }> {
  const db = await getDb();
  const [o] = await db.query<{ c: number }>("select count(*)::int as c from orders where status = 'pending_confirmation'");
  const [r] = await db.query<{ c: number }>("select count(*)::int as c from repair_inquiries where status = 'new'");
  const [m] = await db.query<{ c: number }>("select count(*)::int as c from contact_messages where not handled");
  return { orders: o?.c ?? 0, repairs: r?.c ?? 0, messages: m?.c ?? 0 };
}

/** Real numbers only. Anything we cannot compute from stored data is null, never estimated. */
export async function getDashboardStats(source?: Queryable): Promise<DashboardStats> {
  const db = source ?? await getDb();
  const [o] = await db.query<Record<string, unknown>>(`
    select
      count(*) filter (where status = 'pending_confirmation') as pending,
      count(*) filter (where first_confirmation >= (date_trunc('day', now() at time zone 'Asia/Karachi') - interval '29 days') at time zone 'Asia/Karachi') as confirmed30,
      count(*) filter (where created_at >= (date_trunc('day', now() at time zone 'Asia/Karachi') - interval '29 days') at time zone 'Asia/Karachi') as c30,
      coalesce(sum(total) filter (where delivered_at >= (date_trunc('day', now() at time zone 'Asia/Karachi') - interval '29 days') at time zone 'Asia/Karachi' and status = 'delivered'), 0) as rev30,
      count(*) filter (where delivered_at >= (date_trunc('day', now() at time zone 'Asia/Karachi') - interval '29 days') at time zone 'Asia/Karachi' and status = 'delivered') as valid30,
      count(*) filter (where created_at >= (date_trunc('day', now() at time zone 'Asia/Karachi') - interval '29 days') at time zone 'Asia/Karachi' and status in ('cancelled','rejected')) as cancelled30
    from orders left join (
      select order_id, min(created_at) as first_confirmation from order_status_history
      where to_status = 'confirmed' group by order_id
    ) history on history.order_id = orders.id`);
  const [r] = await db.query<{ c: number }>("select count(*)::int as c from repair_inquiries where status = 'new'");
  const [msg] = await db.query<{ c: number }>("select count(*)::int as c from contact_messages where not handled");
  const [ap] = await db.query<{ c: number }>("select count(*)::int as c from orders where payment_method <> 'cod' and payment_status in ('unpaid','pending','failed') and status not in ('cancelled','rejected','returned')");
  const [adv] = await db.query<{ c: number }>("select count(*)::int as c from orders where payment_method = 'cod' and advance_required > advance_paid and status not in ('cancelled','rejected','returned')");
  const [td] = await db.query<{ c: number }>("select count(*)::int as c from orders where (created_at at time zone 'Asia/Karachi')::date = (now() at time zone 'Asia/Karachi')::date");
  const [rts] = await db.query<{ c: number }>("select count(*)::int as c from orders where status in ('confirmed','processing','packed')");
  const byDay = await db.query<{ day: string; c: number }>(`
    select to_char(d, 'YYYY-MM-DD') as day, coalesce(count(o.id), 0)::int as c
    from generate_series(((now() at time zone 'Asia/Karachi')::date - 13), (now() at time zone 'Asia/Karachi')::date, interval '1 day') as d
    left join orders o on (o.created_at at time zone 'Asia/Karachi')::date = d::date
    group by d order by d`);
  const lowRows = await db.query<{ id: string; name: string; stock: number; variant_label: string | null }>("select id, name, stock, variant_label from products where published and stock <= 3 order by stock, name limit 8");
  const low = lowRows.map((p) => ({ id: p.id, name: displayName(p.name, p.variant_label), stock: p.stock }));
  const [ob] = await db.query<{ c: number }>("select count(*)::int as c from notification_outbox where status = 'pending'");
  const [rep] = await db.query<{ phones: number; repeaters: number }>(`
    select count(*)::int as phones, count(*) filter (where c > 1)::int as repeaters
    from (select phone, count(*) c from orders where status = 'delivered' group by phone) t`);
  const ev = await db.query<{ name: string; c: number }>("select name, count(*)::int as c from analytics_events where created_at > now() - interval '30 days' group by name");

  const valid = n(o.valid30), c30 = n(o.c30);
  return {
    confirmed30: n(o.confirmed30), delivered30: valid, pendingOrders: n(o.pending), orders30: c30, revenue30: n(o.rev30),
    aov30: valid ? Math.round(n(o.rev30) / valid) : 0,
    newRepairs: r?.c ?? 0, openMessages: msg?.c ?? 0, awaitingPayment: ap?.c ?? 0, awaitingAdvance: adv?.c ?? 0, todayOrders: td?.c ?? 0, readyToShip: rts?.c ?? 0,
    ordersByDay: byDay.map((r) => ({ day: r.day, count: r.c })), lowStock: low, outboxPending: ob?.c ?? 0,
    repeatRate: rep && rep.phones > 0 ? rep.repeaters / rep.phones : null,
    cancelRate: c30 ? n(o.cancelled30) / c30 : null,
    funnel: Object.fromEntries(ev.map((e) => [e.name, e.c])),
  };
}

export interface FunnelRow { name: string; mobile: number; desktop: number; unknown: number }

/** Count-only funnel events for the last 30 days, split by phone-width vs larger screens. */
export async function getFunnelReport(): Promise<Record<string, FunnelRow>> {
  const db = await getDb();
  const rows = await db.query<{ name: string; device: string | null; c: number }>(
    "select name, device, count(*)::int as c from analytics_events where created_at > now() - interval '30 days' group by name, device");
  const out: Record<string, FunnelRow> = {};
  for (const r of rows) {
    const row = (out[r.name] ??= { name: r.name, mobile: 0, desktop: 0, unknown: 0 });
    if (r.device === "mobile") row.mobile += r.c; else if (r.device === "desktop") row.desktop += r.c; else row.unknown += r.c;
  }
  return out;
}
