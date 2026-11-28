-- Repair credit (udhaar) and payment methods.
-- 1. Every payment can record HOW the customer paid (bank, wallet, card, crypto...). The account it landed in is still account_id.
alter table repair_payments add column method text;
alter table credit_payments add column method text;

-- 2. A repair has at most one live credit entry, so the repair page and the Credit page can never disagree about what is owed.
create unique index credit_items_one_per_repair on credit_items (source_id) where source_type = 'repair' and status <> 'void';

-- 3. Before this change a repair could be completed with money still owed. That debt was in the ledger but missing from the
--    Credit page. Record each one as an open credit entry (no due date), so it shows up and can be collected.
--    Only repairs whose income was booked by the finance module: one completed before finance existed has no payment records, so
--    "nothing recorded" does not mean "nothing paid", and it must not be turned into a debt.
with owed as (
  select r.id::text as repair_id, r.customer_name, r.phone,
         coalesce(r.final_charge, r.approved_amount, 0) - coalesce((select sum(p.amount) from repair_payments p where p.repair_id = r.id), 0) as amount_left
  from repair_inquiries r
  where r.status = 'completed'
    and exists (select 1 from fin_journals j where j.idem_key = 'repair:' || r.id::text || ':recognized')
    and not exists (select 1 from credit_items i where i.source_type = 'repair' and i.source_id = r.id::text)
), new_parties as (
  insert into credit_parties(kind, name, phone)
  select distinct on (o.phone) 'customer', o.customer_name, o.phone from owed o
  where o.amount_left > 0
    and not exists (select 1 from credit_parties p where p.kind = 'customer' and p.phone = o.phone and p.customer_id is null and p.supplier_id is null)
  order by o.phone
  returning id, phone
)
insert into credit_items(party_id, direction, source_type, source_id, amount, due_date, note)
select coalesce(np.id, (select p.id from credit_parties p where p.kind = 'customer' and p.phone = o.phone and p.customer_id is null and p.supplier_id is null order by p.created_at limit 1)),
       'receivable', 'repair', o.repair_id, o.amount_left, null, 'Unpaid when the device was handed over (before repair credit rules)'
from owed o left join new_parties np on np.phone = o.phone
where o.amount_left > 0;
