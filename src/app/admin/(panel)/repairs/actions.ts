"use server";

import { z } from "zod";
import { getDb } from "@/lib/db";
import { assertAdmin } from "@/lib/auth/session";
import { flash } from "@/lib/admin/flash";
import { sendQueuedEmailSoon } from "@/lib/email/run";
import { REPAIR_STATUSES } from "@/lib/domain/repair-state";
import { RepairError, updateRepair } from "@/lib/repairs/repairs";
import { FinanceError } from "@/lib/finance/ledger";
import { assertFinance } from "@/lib/finance/perms";

export async function updateRepairAction(form: FormData) {
  const admin = await assertAdmin("staff");
  const id = z.string().uuid().safeParse(form.get("id"));
  if (!id.success) flash("/admin/repairs", { error: "Invalid request." });
  const back = `/admin/repairs/${id.data}`;
  const to = String(form.get("to") ?? "");
  const amountRaw = String(form.get("estimateAmount") ?? "").trim();
  // Always sent as a string so an emptied box clears the stored text.
  const text = (k: string) => String(form.get(k) ?? "").trim().slice(0, 1000);
  try {
    await updateRepair(await getDb(), id.data!, {
      to: (REPAIR_STATUSES as readonly string[]).includes(to) ? (to as (typeof REPAIR_STATUSES)[number]) : undefined,
      estimateAmount: amountRaw === "" ? null : Number(amountRaw),
      estimateIsConfirmed: form.get("estimateIsConfirmed") === "on",
      customerMessage: text("customerMessage"),
      staffNotes: text("staffNotes"),
      note: text("note") || undefined,
    }, admin.email);
  } catch (e) {
    if (e instanceof RepairError || e instanceof FinanceError) flash(back, { error: e.message });
    throw e;
  }
  sendQueuedEmailSoon();
  flash(back, { ok: "Repair request updated." });
}

/**
 * Hand a finished device over with the rest owed on credit (udhaar). Only the owner or a manager with finance write access may do this;
 * only the owner may override the overdue and credit-limit rules. Enforced here, not just by hiding the form.
 */
export async function handOverOnCreditAction(form: FormData) {
  const u = await assertFinance("finance_write");
  if (u.role !== "owner" && u.role !== "manager") throw new Error("Not authorized"); // the owner chose: owner and managers only, never staff
  const id = z.string().uuid().safeParse(form.get("id"));
  if (!id.success) flash("/admin/repairs", { error: "Invalid request." });
  const back = `/admin/repairs/${id.data}`;
  const override = u.role === "owner" && form.get("override") === "on";
  try {
    await updateRepair(await getDb(), id.data!, { to: "completed", note: String(form.get("note") ?? "").trim().slice(0, 300) || "Handed over on credit" }, u.email,
      { credit: { dueDate: String(form.get("due") ?? "").trim(), override } });
  } catch (e) {
    if (e instanceof RepairError || e instanceof FinanceError) flash(back, { error: e.message });
    throw e;
  }
  sendQueuedEmailSoon();
  flash(back, { ok: "Handed over on credit. It is listed under Finance → Credit until it is paid." });
}
