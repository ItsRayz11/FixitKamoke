import { z } from "zod";
import type { Db, Queryable } from "@/lib/db";
import { audit } from "@/lib/audit";
import { createCreditItem, ensureParty } from "./credit";
import { ACC, FinanceError, accountId, atomic, post, reverse } from "./ledger";
import { isPayMethod, type PayMethod } from "./pay-methods";
import { issueStock, receiveStock } from "./stock";

const isRecognized = async (q: Queryable, id: string) => (await q.query("select 1 from fin_journals where idem_key = $1", [`repair:${id}:recognized`])).length > 0;
const rs = (n: number) => `Rs. ${n.toLocaleString("en-PK")}`;

/** Repair credit is the exception, not the rule: the longest a customer may be given to pay. */
export const REPAIR_CREDIT_MAX_DAYS = 30;

export interface RepairCredit { id: string; amount: number; paid: number; dueDate: string | null; status: "open" | "settled" | "void"; overdue: boolean }
/** `legacy`: completed before the finance records began. Its payments were never recorded here, so nothing is shown as owed. */
export interface RepairBalance { charge: number; paid: number; left: number; credit: RepairCredit | null; legacy: boolean }

/** What a repair costs, what has been paid and what is left. The one place every screen and rule reads this from. */
export async function repairBalance(q: Queryable, repairId: string): Promise<RepairBalance | null> {
  const r = (await q.query<{ charge: number; paid: string | number; legacy: boolean }>(
    `select coalesce(final_charge, approved_amount, 0) as charge, coalesce((select sum(amount) from repair_payments where repair_id = r.id), 0) as paid,
       (status = 'completed' and not exists (select 1 from fin_journals j where j.idem_key = 'repair:' || r.id::text || ':recognized')) as legacy
     from repair_inquiries r where id = $1`, [repairId]))[0];
  if (!r) return null;
  const c = (await q.query<{ id: string; amount: number; paid: number; due_date: string | null; status: RepairCredit["status"]; overdue: boolean }>(
    `select id, amount, paid, due_date::text, status, (status = 'open' and due_date < (now() at time zone 'Asia/Karachi')::date) as overdue
     from credit_items where source_type = 'repair' and source_id = $1 and status <> 'void'`, [repairId]))[0];
  const paid = Number(r.paid);
  return { charge: r.charge, paid, left: r.legacy ? 0 : Math.max(r.charge - paid, 0), legacy: r.legacy,
    credit: c ? { id: c.id, amount: c.amount, paid: c.paid, dueDate: c.due_date, status: c.status, overdue: c.overdue } : null };
}

/** The credit account (udhaar) for the customer of a repair, created the first time it is needed. */
const repairParty = async (q: Queryable, repairId: string) => {
  const r = (await q.query<{ phone: string; customer_name: string }>("select phone, customer_name from repair_inquiries where id = $1", [repairId]))[0];
  if (!r) throw new FinanceError("Repair not found.");
  return ensureParty(q, { kind: "customer", name: r.customer_name, phone: r.phone });
};

/** A real calendar date in YYYY-MM-DD form (rejects 2026-02-31). */
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

/**
 * Add a spare part to a repair. A part taken from stock leaves the shelf now (ledgered, costed at the average) and its cost is expensed
 * to this repair. A part bought outside needs its cost and the account it was paid from. Nothing is ever guessed.
 */
export async function addRepairPart(db: Db, repairId: string, raw: { productId?: string | null; description?: string; quantity: number; unitCost?: number; payAccount?: string }, actor: string, key: string): Promise<string> {
  const p = z.object({ productId: z.string().uuid().nullish(), description: z.string().trim().max(120).optional(), quantity: z.number().int().min(1), unitCost: z.number().min(0).optional(), payAccount: z.string().optional() }).parse(raw);
  return atomic(db, async (q) => {
    const done = await q.query<{ id: string }>("select id from repair_parts where id::text = $1", [key]);
    if (done[0]) return done[0].id;
    const r = await q.query("select 1 from repair_inquiries where id = $1", [repairId]);
    if (!r[0]) throw new FinanceError("Repair not found.");
    let cost: number | null; let unknown = 0; let desc = p.description ?? "";
    let postedFromStock = false;
    if (p.productId) {
      const prod = (await q.query<{ name: string }>("select name from products where id = $1", [p.productId]))[0];
      if (!prod) throw new FinanceError("Product not found.");
      desc = desc || prod.name;
      const out = await issueStock(q, p.productId, p.quantity, "repair_use", { key: `repair-part:${key}`, refType: "repair", refId: repairId, actor }, true);
      cost = out?.unitCost ?? null; unknown = out?.unknownQty ?? p.quantity; postedFromStock = true;
      const valued = Math.round((out?.valuedQty ?? 0) * (out?.unitCost ?? 0));
      await post(q, { key: `repair-part-cogs:${key}`, memo: `Repair part: ${desc}`, refType: "repair", refId: repairId, actor, lines: [{ account: ACC.cogs, debit: valued }, { account: ACC.inventory, credit: valued }] });
    } else {
      if (p.unitCost === undefined || !p.payAccount) throw new FinanceError("For a part bought outside, enter its cost and the account you paid from.");
      if (!desc) throw new FinanceError("Describe the part.");
      cost = p.unitCost;
      const total = Math.round(p.unitCost * p.quantity);
      await post(q, { key: `repair-part-cash:${key}`, memo: `Repair part (bought): ${desc}`, refType: "repair", refId: repairId, actor, lines: [{ account: ACC.cogs, debit: total }, { account: p.payAccount, credit: total }] });
    }
    void postedFromStock;
    const id = (await q.query<{ id: string }>("insert into repair_parts(id, repair_id, product_id, description, quantity, unit_cost, cost_unknown_qty) values ($1,$2,$3,$4,$5,$6,$7) returning id",
      [key, repairId, p.productId ?? null, desc, p.quantity, cost, unknown]))[0].id;
    await audit(actor, "repair_part_added", "repair", repairId, { desc, quantity: p.quantity }, q);
    return id;
  });
}

/** The repair is finished: its charge becomes income now. Money already paid is applied; the rest is a receivable (or credit). Idempotent. */
export async function recognizeRepair(q: Queryable, repairId: string, actor: string): Promise<void> {
  const r = (await q.query<{ reference: string; final_charge: number | null; approved_amount: number | null; estimate_amount: number | null; phone: string; customer_name: string }>(
    "select reference, final_charge, approved_amount, estimate_amount, phone, customer_name from repair_inquiries where id = $1", [repairId]))[0];
  if (!r) throw new FinanceError("Repair not found.");
  const charge = r.final_charge ?? r.approved_amount ?? 0;
  const held = Number((await q.query<{ n: string | number }>(
    `select coalesce(sum(e.credit - e.debit),0) as n from fin_entries e join fin_journals j on j.id = e.journal_id join fin_accounts a on a.id = e.account_id
     where j.ref_type = 'repair' and j.ref_id = $1 and a.code = $2`, [repairId, ACC.advances]))[0].n);
  const applied = Math.min(Math.max(held, 0), charge);
  const owed = charge - applied;
  await post(q, { key: `repair:${repairId}:recognized`, memo: `Repair completed: ${r.reference}`, refType: "repair", refId: repairId, actor,
    lines: [{ account: ACC.advances, debit: applied }, { account: ACC.receivable, debit: owed, partyType: "customer", partyId: owed > 0 ? await repairParty(q, repairId) : undefined }, { account: ACC.repairIncome, credit: charge }] });
}

/**
 * Customer pays (part of) a repair. Before completion it is a customer advance; after, it settles the receivable and, when the device
 * went out on credit, the credit entry too, so the repair page and the Credit page always agree. Never more than is still owed.
 * Safe to retry with the same key.
 */
export async function recordRepairPayment(db: Db, repairId: string, amount: number, account: string, actor: string, key: string, method?: PayMethod): Promise<void> {
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new FinanceError("Enter the amount received.");
  if (method !== undefined && !isPayMethod(method)) throw new FinanceError("Choose how the customer paid.");
  await atomic(db, async (q) => {
    // Lock order shared with payCredit: the repair first, then its credit entry. A payment taken on the Credit page at the same moment
    // is waited for and counted before the balance below is read, and the two can never deadlock.
    if (!(await q.query("select 1 from repair_inquiries where id = $1 for update", [repairId]))[0]) throw new FinanceError("Repair not found.");
    await q.query("select 1 from credit_items where source_type = 'repair' and source_id = $1 and status <> 'void' for update", [repairId]);
    if ((await q.query("select 1 from repair_payments where idem_key = $1", [key]))[0]) return; // after the lock: a double click is skipped, not an error
    const recognized = await isRecognized(q, repairId);
    const b = (await repairBalance(q, repairId))!;
    if (b.legacy) throw new FinanceError("This repair was completed before payments were recorded here. Record any money for it as a counter or service entry instead.");
    // With no price yet a deposit is allowed; once there is a price (or the repair is done) nobody can pay more than is owed.
    if ((b.charge > 0 || recognized) && amount > b.left) throw new FinanceError(b.left === 0 ? "This repair is already fully paid." : `Only ${rs(b.left)} is still to pay.`);
    const credit = recognized && b.credit?.status === "open" ? b.credit : null;
    if (credit && amount > credit.amount - credit.paid) throw new FinanceError(`Only ${rs(credit.amount - credit.paid)} is still owed on credit.`);
    const j = await post(q, { key: `repair-pay:${key}`, memo: "Repair payment received", refType: "repair", refId: repairId, actor,
      lines: [{ account, debit: amount }, recognized ? { account: ACC.receivable, credit: amount, partyType: "customer", partyId: await repairParty(q, repairId) } : { account: ACC.advances, credit: amount }] });
    const accId = await accountId(q, account);
    await q.query("insert into repair_payments(repair_id, amount, account_id, journal_id, idem_key, actor, method) values ($1,$2,$3,$4,$5,$6,$7)", [repairId, amount, accId, j?.id ?? null, key, actor, method ?? null]);
    if (credit) {
      const paid = credit.paid + amount;
      await q.query("update credit_items set paid = $2, status = $3 where id = $1", [credit.id, paid, paid >= credit.amount ? "settled" : "open"]);
      await q.query("insert into credit_payments(item_id, amount, account_id, journal_id, idem_key, actor, method) values ($1,$2,$3,$4,$5,$6,$7)", [credit.id, amount, accId, j?.id ?? null, `repair-pay:${key}`, actor, method ?? null]);
    }
    await audit(actor, "repair_payment", "repair", repairId, { amount, method: method ?? null, onCredit: Boolean(credit) }, q);
  });
}

/**
 * Hand-over on credit: the device leaves before it is fully paid. Called inside the completion transaction, after income is booked.
 * Rules: a due date within REPAIR_CREDIT_MAX_DAYS is required; a customer with overdue credit, or over their credit limit, only gets
 * more when the owner overrides (`override`), and every decision is in the audit log. Who may call this is checked by the caller.
 */
export async function openRepairCredit(q: Queryable, repairId: string, amount: number, c: { dueDate: string; override: boolean }, actor: string): Promise<void> {
  if (!isDay(c.dueDate)) throw new FinanceError("Choose the date the customer will pay by.");
  const d = (await q.query<{ past: boolean; tooFar: boolean }>(
    "select $1::date < (now() at time zone 'Asia/Karachi')::date as past, $1::date > (now() at time zone 'Asia/Karachi')::date + $2::int as \"tooFar\"", [c.dueDate, REPAIR_CREDIT_MAX_DAYS]))[0];
  if (d.past) throw new FinanceError("The pay-by date cannot be in the past.");
  if (d.tooFar) throw new FinanceError(`Repair credit must be paid within ${REPAIR_CREDIT_MAX_DAYS} days.`);
  const party = await repairParty(q, repairId);
  const overdue = Number((await q.query<{ n: string | number }>(
    "select coalesce(sum(amount - paid), 0) as n from credit_items where party_id = $1 and direction = 'receivable' and status = 'open' and due_date < (now() at time zone 'Asia/Karachi')::date", [party]))[0].n);
  if (overdue > 0 && !c.override) throw new FinanceError(`This customer has ${rs(overdue)} of credit past its due date. Only the owner can give more credit until that is paid.`);
  await createCreditItem(q, { partyId: party, direction: "receivable", sourceType: "repair", sourceId: repairId, amount, dueDate: c.dueDate, allowOverLimit: c.override });
  await audit(actor, "repair_on_credit", "repair", repairId, { amount, dueDate: c.dueDate, override: c.override, overdueBefore: overdue }, q);
}

/** Staff set the final charge and (optional, report-only) labour cost. */
export async function setRepairFinance(db: Db, repairId: string, v: { finalCharge?: number | null; laborCost?: number | null }, actor: string): Promise<void> {
  for (const n of [v.finalCharge, v.laborCost]) if (n != null && (!Number.isSafeInteger(n) || n < 0)) throw new FinanceError("Enter amounts in whole rupees.");
  await atomic(db, async (q) => {
    if (await isRecognized(q, repairId) && v.finalCharge !== undefined) throw new FinanceError("This repair is completed and its income is booked. The final charge can no longer be changed.");
    await q.query("update repair_inquiries set final_charge = coalesce($2, final_charge), labor_cost = coalesce($3, labor_cost), updated_at = now() where id = $1", [repairId, v.finalCharge ?? null, v.laborCost ?? null]);
    await audit(actor, "repair_finance_set", "repair", repairId, v as Record<string, unknown>, q);
  });
}

export interface RepairProfit { id: string; reference: string; device: string; charge: number; partsCost: number; directCosts: number; labor: number; profit: number; unknownCostParts: number }
export async function repairProfit(q: Queryable, from: string, to: string): Promise<RepairProfit[]> {
  const rows = await q.query<{ id: string; reference: string; device: string; charge: string | number; parts: string | number; direct: string | number; labor: number | null; unk: string | number }>(
    `select r.id, r.reference, r.device_brand || ' ' || r.device_model as device, coalesce(r.final_charge, r.approved_amount, 0) as charge,
       coalesce((select sum(round(p.quantity * coalesce(p.unit_cost,0))) from repair_parts p where p.repair_id = r.id),0) as parts,
       coalesce((select sum(x.amount) from expenses x where x.repair_id = r.id and x.voided_at is null),0) as direct,
       r.labor_cost as labor,
       coalesce((select sum(p.cost_unknown_qty) from repair_parts p where p.repair_id = r.id),0) as unk
     from repair_inquiries r where r.status = 'completed' and (r.completed_at at time zone 'Asia/Karachi')::date between $1::date and $2::date order by r.completed_at`, [from, to]);
  return rows.map((r) => {
    const [charge, parts, direct] = [Number(r.charge), Number(r.parts), Number(r.direct)];
    const labor = r.labor ?? 0;
    return { id: r.id, reference: r.reference, device: r.device, charge, partsCost: parts, directCosts: direct, labor, profit: charge - parts - direct - labor, unknownCostParts: Number(r.unk) };
  });
}

/** Remove a part that was not used: restocks (at the cost it left with) and reverses nothing silently; the cost entry is reversed by a new journal. */
export async function removeRepairPart(db: Db, partId: string, actor: string): Promise<void> {
  await atomic(db, async (q) => {
    const p = (await q.query<{ id: string; repair_id: string; product_id: string | null; quantity: number; unit_cost: string | null; cost_unknown_qty: number }>("select * from repair_parts where id = $1 for update", [partId]))[0];
    if (!p) return;
    if (p.product_id) await receiveStock(q, p.product_id, p.quantity, p.unit_cost == null ? null : Number(p.unit_cost), "return", { key: `repair-part-remove:${partId}`, refType: "repair", refId: p.repair_id, actor }, p.cost_unknown_qty);
    const j = await q.query<{ id: string }>("select id from fin_journals where idem_key in ($1, $2)", [`repair-part-cogs:${partId}`, `repair-part-cash:${partId}`]);
    for (const x of j) await reverse(q, x.id, actor, "part removed from repair");
    await q.query("delete from repair_parts where id = $1", [partId]);
    await audit(actor, "repair_part_removed", "repair", p.repair_id, { partId }, q);
  });
}
