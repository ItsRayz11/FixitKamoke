/** Statuses after which the customer owes nothing more, so no page may ask for money. */
const CLOSED = ["cancelled", "rejected", "return_requested", "returned"];
export const orderClosed = (status: string) => CLOSED.includes(status);

/** The money came in, even if some or all of it went back since: this order is never asked for payment again. */
export const paymentSettled = (paymentStatus: string) => ["paid", "refunded", "partially_refunded"].includes(paymentStatus);

/** An online payment in one or two words. */
export function paymentWord(status: string, paymentStatus: string): string {
  if (paymentStatus === "paid") return "paid";
  if (paymentStatus === "refunded") return "refunded";
  if (paymentStatus === "partially_refunded") return "partly refunded";
  return orderClosed(status) ? "not paid" : "awaiting payment";
}

export interface OrderHead {
  title: string;
  note: string;
  /** Replaces the status words beside the light, when payment is what the order waits for. */
  waiting?: string;
  /** The order got through, so the page may draw its tick. */
  tick: boolean;
}

/** What the order page says first. It is opened right after ordering and again days later, so it follows the order. */
export function orderHead(o: { status: string; customerName: string; orderNumber: string; paymentMethod: string; paymentStatus: string; shippingStatus: string }): OrderHead {
  const name = o.customerName.trim().split(/\s+/)[0];
  const track = `Save this page or your order number ${o.orderNumber} to track it later.`;
  switch (o.status) {
    case "pending_confirmation":
      if (o.paymentMethod === "online" && !paymentSettled(o.paymentStatus))
        return { title: `Thank you, ${name}. Your order is saved.`, note: `It is not paid yet: finish the payment below so we can confirm it. ${track}`, waiting: "Waiting for your payment", tick: false };
      return { title: `Thank you, ${name}. Your order is received.`, note: `This is not yet a confirmed order: we will contact you to confirm it${o.shippingStatus === "needs_confirmation" ? " and your delivery fee" : ""}. ${track}`, waiting: "Waiting for our confirmation", tick: true };
    case "confirmed": return { title: `${name}, your order is confirmed.`, note: `We will prepare it next. ${track}`, tick: true };
    case "processing": return { title: `${name}, we are preparing your order.`, note: track, tick: true };
    case "packed": return { title: `${name}, your order is packed.`, note: `It is ready to send. ${track}`, tick: true };
    case "shipped": return { title: `${name}, your order is on its way.`, note: track, tick: true };
    case "out_for_delivery": return { title: `${name}, your order is out for delivery.`, note: "Please keep your phone close so the rider can reach you.", tick: true };
    case "delivered": return { title: `${name}, your order is delivered.`, note: `Thank you for buying from us. If something is wrong with it, contact us with your order number ${o.orderNumber}.`, tick: true };
    case "failed_delivery": return { title: "We could not deliver your order.", note: `Contact us with your order number ${o.orderNumber} to arrange the next step.`, tick: false };
    case "cancelled": return { title: "This order is cancelled.", note: `There is nothing to pay. If you already sent money for it, contact us with your order number ${o.orderNumber}.`, tick: false };
    case "rejected": return { title: "We could not accept this order.", note: `There is nothing to pay. If you already sent money for it, contact us with your order number ${o.orderNumber}.`, tick: false };
    case "return_requested": return { title: "Your return request is with us.", note: `For questions, contact us with your order number ${o.orderNumber}.`, tick: false };
    case "returned": return { title: "This order was returned.", note: `For questions, contact us with your order number ${o.orderNumber}.`, tick: false };
    default: return { title: `Your order ${o.orderNumber}`, note: track, tick: false };
  }
}
