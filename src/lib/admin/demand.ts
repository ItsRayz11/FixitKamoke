import type { Queryable } from "@/lib/db";

// Two complete local weeks, with each order attributed to its first confirmation.
export async function demand(db: Queryable) {
  return db.query<{
    id: string; name: string; stock: number; recent: number; previous: number;
    waiting: number; lost: number; delivered: number; ready: boolean;
  }>(`
    with confirmations as (
      select order_id, (min(created_at) at time zone 'Asia/Karachi')::date as day
      from order_status_history where to_status='confirmed' group by order_id
    ), period as (select (now() at time zone 'Asia/Karachi')::date as today),
    sales as (
      select i.product_id,
        count(distinct o.id) filter (where day >= today-7)::int recent,
        count(distinct o.id) filter (where day < today-7)::int previous,
        count(distinct o.id) filter (where day >= today-7 and o.status in ('cancelled','returned','rejected'))::int lost,
        count(distinct o.id) filter (where day >= today-7 and o.status='delivered')::int delivered
      from confirmations join orders o on o.id=order_id join order_items i on i.order_id=o.id
      cross join period where day >= today-14 and day < today group by i.product_id
    ), alerts as (
      select product_id,count(*)::int waiting from stock_alerts where notified_at is null group by product_id
    )
    select p.id, concat_ws(' · ', p.name, p.variant_label) as name, p.stock,
      coalesce(recent,0) recent, coalesce(previous,0) previous, coalesce(waiting,0) waiting,
      coalesce(lost,0) lost, coalesce(delivered,0) delivered,
      exists(select 1 from product_images i where i.product_id=p.id and i.kind='photo'
        and i.url like 'https://%') as ready
    from products p left join sales s on p.id=s.product_id left join alerts a on p.id=a.product_id
    where p.published and not p.archived
    order by recent desc, waiting desc, previous desc, p.name limit 20`);
}

/** Never display free-text repair descriptions in marketing reports. */
export function repairDemand(db: Queryable) {
  return db.query<{ kind: string; requests: number; approved: number }>(`
    select case
      when issue ~* 'battery|drain' then 'Battery'
      when issue ~* 'charging|charger|usb|charge' then 'Charging'
      when issue ~* 'screen|display|glass' then 'Screen'
      when issue ~* 'speaker|microphone|sound' then 'Audio'
      when issue ~* 'water|liquid' then 'Liquid damage'
      else 'Other' end as kind,
      count(*)::int requests, count(approved_at)::int approved
    from repair_inquiries where created_at >= now() - interval '30 days'
    group by 1 order by requests desc, kind`);
}
