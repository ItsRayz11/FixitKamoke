import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPgliteDb, type Db } from "@/lib/db";
import { migrate } from "@/lib/db/migrate";
import { updateRepair } from "@/lib/repairs/repairs";
import { ACC, balanceOf, ledgerIsBalanced } from "@/lib/finance/ledger";
import { CreditLimitError, aging, payCredit, setCreditLimit } from "@/lib/finance/credit";
import { REPAIR_CREDIT_MAX_DAYS, recognizeRepair, recordRepairPayment, repairBalance } from "@/lib/finance/repairs";
import type { PayMethod } from "@/lib/finance/pay-methods";

/** Repair credit (udhaar): pay first, credit only as an approved exception, and one set of numbers on every page. */
let db: Db;
let today: string;
const shift = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const key = () => crypto.randomUUID();

/** A repair that is fixed and waiting for the customer, at an agreed price. */
async function readyRepair(price: number, phone = `0300 ${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`) {
  const ref = `RC-${crypto.randomUUID().slice(0, 8)}`;
  return (await db.query<{ id: string }>(
    `insert into repair_inquiries(reference, tracking_token_hash, customer_name, phone, device_brand, device_model, issue, status, estimate_amount, approved_amount, approved_at)
     values ($1, $1, 'Ali Credit', $2, 'Tecno', 'Spark 10', 'charging port', 'ready', $3, $3, now()) returning id`, [ref, phone, price]))[0].id;
}
const status = async (id: string) => (await db.query<{ status: string }>("select status from repair_inquiries where id = $1", [id]))[0].status;
const incomeBooked = async (id: string) => (await db.query("select 1 from fin_journals where idem_key = $1", [`repair:${id}:recognized`])).length > 0;
const pay = (id: string, amount: number, method: PayMethod = "cash", account: string = ACC.cash) => recordRepairPayment(db, id, amount, account, "staff@test", key(), method);
const handOver = (id: string, dueDate: string, override = false) => updateRepair(db, id, { to: "completed" }, "manager@test", { credit: { dueDate, override } });

beforeAll(async () => {
  db = await createPgliteDb();
  await migrate(db);
  today = (await db.query<{ d: string }>("select (now() at time zone 'Asia/Karachi')::date::text as d"))[0].d;
});
afterAll(async () => db?.close());

describe("pay first", () => {
  it("a device cannot be handed over while money is owed, and goes once it is paid", async () => {
    const id = await readyRepair(3000);
    await expect(updateRepair(db, id, { to: "completed" }, "staff@test")).rejects.toThrow(/still owes Rs\. 3,000/);
    expect(await status(id)).toBe("ready");
    await pay(id, 1000, "easypaisa", ACC.easypaisa);
    await expect(updateRepair(db, id, { to: "completed" }, "staff@test")).rejects.toThrow(/still owes Rs\. 2,000/);
    await pay(id, 2000, "sadapay", ACC.bank);
    await updateRepair(db, id, { to: "completed" }, "staff@test");
    expect(await status(id)).toBe("completed");
    expect((await repairBalance(db, id))).toMatchObject({ charge: 3000, paid: 3000, left: 0, credit: null });
  });

  it("nobody can pay more than is owed, and the payment method is kept", async () => {
    const id = await readyRepair(1500);
    await expect(pay(id, 1600)).rejects.toThrow(/Only Rs\. 1,500/);
    await pay(id, 1500, "meezan", ACC.bank);
    await expect(pay(id, 1)).rejects.toThrow(/already fully paid/);
    await expect(recordRepairPayment(db, id, 10, ACC.cash, "s", key(), "bitcoin-atm" as PayMethod)).rejects.toThrow(/how the customer paid/);
    expect((await db.query<{ method: string }>("select method from repair_payments where repair_id = $1", [id]))[0].method).toBe("meezan");
  });
});

describe("hand over on credit", () => {
  it("needs a real pay-by date, not in the past and within the limit; a refused attempt changes nothing", async () => {
    const id = await readyRepair(2500);
    for (const [due, msg] of [["", /pay by/], ["2026-02-31", /pay by/], [shift(-1), /past/], [shift(REPAIR_CREDIT_MAX_DAYS + 1), new RegExp(`within ${REPAIR_CREDIT_MAX_DAYS} days`)]] as const) {
      await expect(handOver(id, due)).rejects.toThrow(msg);
      expect(await status(id)).toBe("ready");
      expect(await incomeBooked(id)).toBe(false); // the whole hand-over rolled back, income included
    }
    await handOver(id, shift(REPAIR_CREDIT_MAX_DAYS)); // the last allowed day is fine
    expect(await status(id)).toBe("completed");
  });

  it("puts only what is left on credit, shows it on the Credit page, and both pages take payments that agree", async () => {
    const phone = "0311 2223334";
    const id = await readyRepair(5000, phone);
    await pay(id, 2000);
    await handOver(id, shift(7));
    const b = (await repairBalance(db, id))!;
    expect(b).toMatchObject({ charge: 5000, paid: 2000, left: 3000, credit: { amount: 3000, paid: 0, dueDate: shift(7), status: "open", overdue: false } });
    const party = (await db.query<{ id: string }>("select id from credit_parties where phone = $1", [phone]))[0].id;
    expect((await aging(db, "receivable")).find((r) => r.partyId === party)?.total).toBe(3000); // listed on the Credit page

    // Paid on the repair page: the credit entry follows.
    await pay(id, 1000, "jazzcash", ACC.jazzcash);
    expect((await repairBalance(db, id))!.credit).toMatchObject({ paid: 1000, status: "open" });
    await expect(pay(id, 2500)).rejects.toThrow(/Only Rs\. 2,000/);

    // Paid on the Credit page: the repair page follows.
    const item = b.credit!.id;
    await expect(payCredit(db, item, 2001, ACC.cash, "staff@test", key(), "cash")).rejects.toThrow(/Only Rs\. 2,000/);
    await payCredit(db, item, 2000, ACC.bank, "staff@test", key(), "hbl");
    const after = (await repairBalance(db, id))!;
    expect(after).toMatchObject({ paid: 5000, left: 0, credit: { paid: 3000, status: "settled" } });
    expect((await db.query<{ method: string }>("select method from repair_payments where repair_id = $1 order by created_at desc limit 1", [id]))[0].method).toBe("hbl");
    expect((await db.query<{ n: number }>("select count(*)::int as n from credit_payments where item_id = $1", [item]))[0].n).toBe(2);
    expect(await ledgerIsBalanced(db)).toBe(true);
  });

  it("the money adds up: receivables rise by what went out on credit and fall back to zero when it is paid", async () => {
    const before = await balanceOf(db, ACC.receivable);
    const id = await readyRepair(4000);
    await handOver(id, shift(3));
    expect(await balanceOf(db, ACC.receivable)).toBe(before + 4000);
    await expect(updateRepair(db, id, { estimateAmount: 100 }, "staff@test")).rejects.toThrow(/price can no longer be changed/); // the debt cannot be edited away
    await updateRepair(db, id, { estimateAmount: 4000, staffNotes: "collected" }, "staff@test"); // saving other fields with the same price still works
    await pay(id, 4000, "nayapay", ACC.bank);
    expect(await balanceOf(db, ACC.receivable)).toBe(before);
  });

  it("a customer with overdue credit gets no more unless the owner overrides", async () => {
    const phone = "0322 5556667";
    const first = await readyRepair(1200, phone);
    await handOver(first, shift(5));
    await db.query("update credit_items set due_date = $2 where source_id = $1", [first, shift(-3)]); // time passes: now overdue
    expect((await repairBalance(db, first))!.credit?.overdue).toBe(true);

    const second = await readyRepair(800, phone);
    await expect(handOver(second, shift(5))).rejects.toThrow(/Rs\. 1,200 of credit past its due date/);
    expect(await status(second)).toBe("ready");
    await handOver(second, shift(5), true);
    expect(await status(second)).toBe("completed");
    const a = (await db.query<{ detail: { override: boolean; overdueBefore: number } }>("select detail from audit_events where action = 'repair_on_credit' and entity_id = $1", [second]))[0];
    expect(a.detail).toMatchObject({ override: true, overdueBefore: 1200 });
  });

  it("the customer's credit limit applies, and only an owner override goes past it", async () => {
    const phone = "0333 7778889";
    const first = await readyRepair(500, phone);
    await handOver(first, shift(10));
    const party = (await db.query<{ id: string }>("select id from credit_parties where phone = $1", [phone]))[0].id;
    await setCreditLimit(db, party, 1000, "owner@test");
    const second = await readyRepair(700, phone);
    await expect(handOver(second, shift(10))).rejects.toBeInstanceOf(CreditLimitError);
    await handOver(second, shift(10), true);
    expect(await status(second)).toBe("completed");
  });
});

describe("repairs completed before these rules", () => {
  it("unpaid balances are moved onto the Credit page once, never twice", async () => {
    const id = await readyRepair(900, "0345 1112223");
    await db.tx(async (q) => { // the old way: handed over unpaid, income booked, nothing on the Credit page
      await q.query("update repair_inquiries set status = 'completed', completed_at = now() where id = $1", [id]);
      await recognizeRepair(q, id, "old@test");
    });
    const sql = fs.readFileSync(path.join(process.cwd(), "db", "migrations", "021_repair_credit.sql"), "utf8");
    const backfill = sql.slice(sql.indexOf("with owed as"));
    await db.exec(backfill);
    await db.exec(backfill);
    const items = await db.query<{ amount: number; due_date: string | null }>("select amount, due_date from credit_items where source_type = 'repair' and source_id = $1", [id]);
    expect(items).toEqual([{ amount: 900, due_date: null }]);
    await pay(id, 900, "raast", ACC.bank);
    expect((await repairBalance(db, id))!.credit?.status).toBe("settled");
  });
});

describe("review fixes", () => {
  it("a repair completed before finance existed is never turned into a debt, and takes no payments here", async () => {
    const id = await readyRepair(2200, "0346 9998887");
    await db.query("update repair_inquiries set status = 'completed', completed_at = now() where id = $1", [id]); // no income booked: pre-finance
    const sql = fs.readFileSync(path.join(process.cwd(), "db", "migrations", "021_repair_credit.sql"), "utf8");
    await db.exec(sql.slice(sql.indexOf("with owed as")));
    expect((await db.query("select 1 from credit_items where source_id = $1", [id])).length).toBe(0);
    expect(await repairBalance(db, id)).toMatchObject({ legacy: true, left: 0, credit: null });
    await expect(pay(id, 100)).rejects.toThrow(/before payments were recorded here/);
  });

  it("the same payment sent twice (a double click) is recorded once, on both pages", async () => {
    const id = await readyRepair(3000);
    const k = key();
    await recordRepairPayment(db, id, 1000, ACC.cash, "s", k, "cash");
    await recordRepairPayment(db, id, 1000, ACC.cash, "s", k, "cash");
    expect((await repairBalance(db, id))!.paid).toBe(1000);
    await handOver(id, shift(2));
    const item = (await repairBalance(db, id))!.credit!.id;
    const k2 = key();
    await payCredit(db, item, 500, ACC.cash, "s", k2, "upaisa");
    await payCredit(db, item, 500, ACC.cash, "s", k2, "upaisa");
    expect((await repairBalance(db, id))).toMatchObject({ paid: 1500, credit: { paid: 500 } });
  });

  it("only real method names count", async () => {
    const { isPayMethod } = await import("@/lib/finance/pay-methods");
    for (const bad of ["toString", "constructor", "__proto__", "hasOwnProperty", "", "Cash"]) expect(isPayMethod(bad)).toBe(false);
    for (const good of ["cash", "sadapay", "nayapay", "meezan", "raast", "card", "crypto"]) expect(isPayMethod(good)).toBe(true);
  });
});
