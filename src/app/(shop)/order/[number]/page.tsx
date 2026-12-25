import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { findOrderByToken, orderLamp, STATUS_LABEL } from "@/lib/orders/lookup";
import { orderClosed, orderHead, paymentSettled } from "@/lib/domain/order-head";
import { StatusLamp } from "@/components/ui/status-lamp";
import { OrderDetails } from "@/components/order/order-details";
import { whatsappLink } from "@/lib/whatsapp";
import { getStore } from "@/lib/settings";
import { formatPKR } from "@/lib/domain/money";
import { isManualMethod, paymentLabel } from "@/lib/domain/payment-label";
import { PayNow } from "@/components/order/pay-now";
import { cloudinaryConfig } from "@/lib/cloudinary";
import { TransferReferenceForm } from "@/components/order/transfer-reference-form";

export const dynamic = "force-dynamic";
// Private page: never index, never cache shared.
export const metadata: Metadata = { title: "Order confirmation", robots: { index: false, follow: false } };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string; pay?: string }> }) {
  const [{ number }, { t, pay }] = await Promise.all([params, searchParams]);
  const order = t ? await findOrderByToken(await getDb(), number, t) : null;

  if (!order) {
    return (
      <div className="container-x py-12 text-center">
        <h1 className="page-title">We could not open that order</h1>
        <p className="mt-2 text-muted">The link may be incomplete. You can look up your order with its number and the phone number you used.</p>
        <Link href="/track" className="btn btn-primary mt-6">Track an order</Link>
      </div>
    );
  }
  const store = await getStore();
  const wa = whatsappLink({ kind: "order", orderNumber: order.orderNumber }, store.whatsappNumber);
  const hasBank = Boolean(store.bankAccountNumber || store.paymentInstructions);
  const channel = process.env.WHATSAPP_CHANNEL_URL;
  const closed = orderClosed(order.status);
  const head = orderHead(order);
  const settled = paymentSettled(order.paymentStatus);
  const advanceOpen = !closed && !settled && order.status !== "delivered" && order.paymentMethod === "cod" && order.advanceRequired > 0 && order.advancePaid < order.advanceRequired;
  const manual = !closed && !settled && isManualMethod(order.paymentMethod);
  const showBank = (advanceOpen && (hasBank || !(store.jazzcashEnabled && store.jazzcashNumber) && !(store.easypaisaEnabled && store.easypaisaNumber))) || (manual && order.paymentMethod === "bank_transfer");
  const showJazz = (advanceOpen && store.jazzcashEnabled === true && !!store.jazzcashNumber) || (manual && order.paymentMethod === "jazzcash_manual");
  const showEasy = (advanceOpen && store.easypaisaEnabled === true && !!store.easypaisaNumber) || (manual && order.paymentMethod === "easypaisa_manual");
  return (
    <div className="container-x max-w-2xl py-8 sm:py-12">
      {channel && /^https:\/\/www\.whatsapp\.com\/channel\/[a-zA-Z0-9_-]+$/.test(channel) &&
        ["confirmed","processing","packed","shipped","out_for_delivery","delivered"].includes(order.status) &&
        <a className="mb-4 inline-flex min-h-11 items-center text-sm underline" href={channel} rel="noreferrer" target="_blank">Follow Kamoke deals on WhatsApp</a>}
      {/* The ticket's head: the reference as a reading, and a light that follows the order's real status. */}
      <p className="flex flex-wrap items-center gap-3">
        <span className="lcd text-sm"><span className="lcd-dim">Order</span>{order.orderNumber}</span>
        <StatusLamp state={orderLamp(order.status)} className="text-sm text-text-2" testId="order-head-status">{head.waiting ?? STATUS_LABEL[order.status] ?? order.status}</StatusLamp>
      </p>
      {head.tick && (
        <svg className="order-tick mt-6 text-ok" data-testid="order-tick" aria-hidden="true" width="56" height="56" viewBox="0 0 56 56" fill="none" stroke="currentColor" strokeWidth="3">
          <circle cx="28" cy="28" r="26" pathLength={1} /><path d="M17 28.5l8 8L40 20.5" pathLength={1} />
        </svg>
      )}
      <h1 className="page-title mt-4 !text-[2rem] sm:!text-[2.75rem] break-words">{head.title}</h1>
      <p className="mt-2 text-muted">{head.note}</p>
      <div className="mt-6"><OrderDetails order={order} /></div>
      {!closed && order.paymentMethod === "online" && !settled && t && <PayNow orderNumber={order.orderNumber} token={t} failed={pay === "failed"} />}
      {!closed && order.paymentMethod !== "cod" && order.paymentStatus === "paid" && <p role="status" className="mt-4 bg-green-pale p-4 text-sm font-semibold text-ok">Payment received. Thank you.</p>}
      {!closed && order.status !== "delivered" && order.paymentMethod === "cod" && order.advanceRequired > 0 && order.advancePaid >= order.advanceRequired && (
        <p role="status" className="mt-4 bg-green-pale p-4 text-sm font-semibold text-ok">Advance received. Thank you. The rest is paid when your order is delivered.</p>
      )}
      {(advanceOpen || manual) && (
        <section aria-labelledby="bank" className="mt-4 border border-line bg-surface p-5">
          <h2 id="bank" className="text-lg">{advanceOpen ? `Pay your advance of ${formatPKR(order.advanceRequired)}` : `How to pay by ${paymentLabel(order.paymentMethod).toLowerCase()}`}</h2>
          {advanceOpen && <p className="mt-1 text-sm text-muted">Send the advance by bank transfer or wallet. We confirm your order after we have checked that it arrived. The remaining {formatPKR(order.total - order.advanceRequired)} is paid on delivery.</p>}
          {showBank && (hasBank ? (
            <dl className="mt-2 space-y-1 text-sm">
              {store.bankName && <div className="flex justify-between gap-4"><dt className="text-muted">Bank</dt><dd className="min-w-0 break-words font-semibold">{store.bankName}</dd></div>}
              {store.bankAccountTitle && <div className="flex justify-between gap-4"><dt className="text-muted">Account title</dt><dd className="min-w-0 break-words font-semibold">{store.bankAccountTitle}</dd></div>}
              {store.bankAccountNumber && <div className="flex justify-between gap-4"><dt className="text-muted">Account / IBAN</dt><dd className="min-w-0 break-all font-semibold">{store.bankAccountNumber}</dd></div>}
              <div className="flex justify-between gap-4"><dt className="text-muted">Reference</dt><dd className="font-semibold">{order.orderNumber}</dd></div>
            </dl>
          ) : (
            <p className="mt-2 text-sm text-muted">We will send you the account details by message. Please wait for them before paying.</p>
          ))}
          {showJazz && <WalletBlock name="JazzCash" title={store.jazzcashTitle} number={store.jazzcashNumber} orderNumber={order.orderNumber} />}
          {showEasy && <WalletBlock name="Easypaisa" title={store.easypaisaTitle} number={store.easypaisaNumber} orderNumber={order.orderNumber} />}
          {store.paymentInstructions && <p className="mt-3 whitespace-pre-line text-sm"><strong>Other ways to pay:</strong> {store.paymentInstructions}</p>}
          <p className="mt-3 text-xs text-muted">Your order is only prepared once we have confirmed your {order.paymentMethod === "cod" ? "advance" : "payment"}.</p>
          {t && !settled && <TransferReferenceForm orderNumber={order.orderNumber} token={t} alreadySent={order.paymentStatus === "pending"} canUpload={cloudinaryConfig() !== null} receiptCount={order.receiptCount} />}
        </section>
      )}
      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-6 text-sm font-semibold">
        <Link href="/track" className="inline-flex min-h-11 items-center underline underline-offset-4">Track this order later</Link>
        {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">Message us on WhatsApp</a>}
        <Link href="/shop" className="inline-flex min-h-11 items-center underline underline-offset-4">Continue shopping</Link>
        <Link href="/blog" className="inline-flex min-h-11 items-center underline underline-offset-4">Care and buying guides</Link>
      </div>
    </div>
  );
}

function WalletBlock({ name, title, number, orderNumber }: { name: string; title?: string | null; number?: string | null; orderNumber: string }) {
  return (
    <dl className="mt-2 space-y-1 text-sm" aria-label={`${name} details`}>
      <div className="flex justify-between gap-4"><dt className="text-muted">{name} number</dt><dd className="min-w-0 break-all font-semibold">{number ?? "We will message you the number"}</dd></div>
      {title && <div className="flex justify-between gap-4"><dt className="text-muted">Account title</dt><dd className="min-w-0 break-words font-semibold">{title}</dd></div>}
      <div className="flex justify-between gap-4"><dt className="text-muted">Note / reference</dt><dd className="font-semibold">{orderNumber}</dd></div>
    </dl>
  );
}
