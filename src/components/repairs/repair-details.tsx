import { formatPKR } from "@/lib/domain/money";
import { REPAIR_LABEL, repairLamp, type RepairStatus } from "@/lib/domain/repair-state";
import type { RepairView } from "@/lib/repairs/repairs";
import { RepairSteps } from "@/components/repairs/repair-steps";
import { EstimateResponse } from "@/components/repairs/estimate-response";

/** `token` is only passed on the private status page; without it the customer cannot approve here (a phone number alone is not enough proof). */
/** The ticket's light: amber while the repair waits for the customer, green once approved and working, off before. */
export function RepairDetails({ repair, token }: { repair: RepairView; token?: string }) {
  return (
    <section className="border border-line bg-surface p-5 sm:p-6" aria-label={`Repair request ${repair.reference}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="lcd text-base font-medium"><span aria-hidden="true" className="lcd-dim text-xs">Ref</span><span data-testid="repair-reference">{repair.reference}</span></h2>
        <span className="inline-flex items-center gap-2.5 text-sm font-semibold" data-testid="repair-status"><span aria-hidden="true" className="lamp" data-state={repairLamp(repair.status)} />{REPAIR_LABEL[repair.status]}</span>
      </div>
      <div className="mt-4"><RepairSteps status={repair.status} /></div>
      <p className="mt-5 border-t border-line pt-4 text-sm"><strong>{repair.deviceBrand} {repair.deviceModel}</strong></p>
      <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{repair.issue}</p>
      {repair.photoCount > 0 && <p className="mt-1 text-sm text-muted">{repair.photoCount} {repair.photoCount === 1 ? "picture" : "pictures"} attached.</p>}
      {repair.estimateAmount !== null && (
        <p className="mt-4 rounded-[8px] bg-lcd p-3 font-mono text-sm text-lcd-ink shadow-[inset_0_0_0_1px_var(--lcd-bezel)]" data-testid="repair-price">
          {repair.estimateIsConfirmed
            ? <><strong>Confirmed price:</strong> {formatPKR(repair.estimateAmount)}</>
            : <><strong>Estimate (not a final price):</strong> {formatPKR(repair.estimateAmount)}. We will confirm the price with you before any work starts.</>}
        </p>
      )}
      {repair.canRespond && repair.estimateAmount !== null && (token
        ? <EstimateResponse reference={repair.reference} token={token} amount={repair.estimateAmount} isConfirmed={repair.estimateIsConfirmed} />
        : <p className="mt-4 rounded border border-line bg-canvas p-3 text-sm" data-testid="approve-hint">We are waiting for your go-ahead on this price. Open the link from your confirmation to approve it, or message us.</p>)}
      {!repair.canRespond && repair.approvedAt && repair.approvedAmount !== null && <p className="mt-3 text-sm text-ok" data-testid="approved-note">You approved {formatPKR(repair.approvedAmount)}.</p>}
      {repair.customerMessage && <p className="mt-3 rounded border border-line p-3 text-sm"><strong>Message from Fixit:</strong> {repair.customerMessage}</p>}
      <ol className="mt-4 space-y-1 text-sm">
        {repair.history.map((h, i) => (
          <li key={i}><span className="font-semibold">{REPAIR_LABEL[h.status as RepairStatus] ?? h.status}</span> <span className="font-mono text-xs text-muted">· {new Date(h.at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</span></li>
        ))}
      </ol>
    </section>
  );
}
