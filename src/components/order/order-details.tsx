import { paymentLabel } from "@/lib/domain/payment-label";
import { formatPKR } from "@/lib/domain/money";
import type { OrderView } from "@/lib/orders/lookup";
import { STATUS_LABEL, orderLamp } from "@/lib/domain/order-status";
import { orderClosed, paymentWord } from "@/lib/domain/order-head";
import { StatusLamp } from "@/components/ui/status-lamp";

/** `payHint`: shown on pages reached without the private confirmation link, where the payment instructions are not displayed. */
export function OrderDetails({ order, payHint = false }: { order: OrderView; payHint?: boolean }) {
  return (
    <section className="rounded-[var(--radius-md)] border border-line bg-surface p-5" aria-label={`Order ${order.orderNumber}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold" data-testid="order-number">{order.orderNumber}</h2>
        <StatusLamp state={orderLamp(order.status)} className="text-sm" testId="order-status">{STATUS_LABEL[order.status] ?? order.status}</StatusLamp>
      </div>
      <ul className="mt-4 divide-y divide-line text-sm">
        {order.items.map((i) => (
          <li key={i.name} className="flex justify-between py-2"><span>{i.quantity} × {i.name}</span><span>{formatPKR(i.lineTotal)}</span></li>
        ))}
      </ul>
      <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPKR(order.subtotal)}</dd></div>
        {order.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{formatPKR(order.discount)}</dd></div>}
        <div className="flex justify-between"><dt>Delivery</dt><dd>{order.shippingStatus === "needs_confirmation" ? "To be confirmed by us" : order.shippingFee === 0 ? "Free" : formatPKR(order.shippingFee)}</dd></div>
        <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd data-testid="order-total">{formatPKR(order.total)}</dd></div>
      </dl>
      {order.advanceRequired > 0 && (
        <dl className="mt-3 space-y-1 rounded-[var(--radius-sm)] bg-canvas p-3 text-sm" aria-label="Advance and balance">
          <div className="flex justify-between gap-4"><dt>Advance {order.advancePaid >= order.advanceRequired ? "received" : "to pay now"}</dt><dd className="font-bold" data-testid="advance-amount">{formatPKR(order.advancePaid >= order.advanceRequired ? order.advancePaid : order.advanceRequired)}</dd></div>
          <div className="flex justify-between gap-4"><dt>Pay on delivery</dt><dd className="font-bold" data-testid="balance-amount">{formatPKR(order.total - (order.advancePaid >= order.advanceRequired ? order.advancePaid : order.advanceRequired))}</dd></div>
        </dl>
      )}
      {order.carrier && (
        <p className="mt-3 text-sm" data-testid="tracking-info"><strong>Courier:</strong> {order.carrier}{order.trackingNumber && <> · <strong>Tracking number:</strong> <span className="break-all font-mono">{order.trackingNumber}</span></>}</p>
      )}
      {payHint && !orderClosed(order.status) && order.status !== "delivered" && order.paymentMethod === "cod" && order.advanceRequired > order.advancePaid && (
        <p className="mt-3 rounded-[var(--radius-sm)] border border-line bg-accent-soft p-3 text-sm" data-testid="pay-hint">Your advance has not been confirmed yet. The payment details are on the page you saw right after ordering (open the link from your confirmation). If you cannot find it, message us and we will send them.</p>
      )}
      <p className="mt-3 text-sm text-muted">Payment: {paymentLabel(order.paymentMethod, order.paymentProvider)}{order.paymentMethod === "online" ? `, ${paymentWord(order.status, order.paymentStatus)}` : ""} · Deliver to: {order.city}</p>
      <ol className="mt-4 space-y-1 text-sm">
        {order.history.map((h, i) => (
          <li key={i}><span className="font-semibold">{STATUS_LABEL[h.status] ?? h.status}</span> <span className="text-muted">· {new Date(h.at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</span></li>
        ))}
      </ol>
    </section>
  );
}
