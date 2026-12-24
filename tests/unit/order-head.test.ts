import { describe, expect, it } from "vitest";
import { orderClosed, orderHead, paymentSettled, paymentWord } from "@/lib/domain/order-head";
import { ORDER_STATUSES } from "@/lib/domain/order-state";

const o = (status: string, more = {}) => ({ status, customerName: "Ali Raza", orderNumber: "FX-1", paymentMethod: "cod", paymentStatus: "unpaid", shippingStatus: "quoted", ...more });

describe("the head of the order page", () => {
  it("has its own words for every status", () => {
    const titles = ORDER_STATUSES.map((s) => orderHead(o(s)).title);
    expect(new Set(titles).size).toBe(ORDER_STATUSES.length);
    expect(titles.some((t) => t.includes("FX-1"))).toBe(false); // the fallback title
  });
  it("draws the tick only for an order that got through", () => {
    expect(orderHead(o("pending_confirmation")).tick).toBe(true);
    expect(orderHead(o("pending_confirmation", { paymentMethod: "online" })).tick).toBe(false);
    expect(orderHead(o("pending_confirmation", { paymentMethod: "online", paymentStatus: "paid" })).tick).toBe(true);
    for (const s of ["cancelled", "rejected", "failed_delivery", "returned"]) expect(orderHead(o(s)).tick).toBe(false);
  });
  it("never says a closed order waits for confirmation, and knows which are closed", () => {
    for (const s of ORDER_STATUSES.filter(orderClosed)) expect(orderHead(o(s)).waiting).toBeUndefined();
    expect(orderClosed("cancelled")).toBe(true);
    expect(orderClosed("confirmed")).toBe(false);
  });
  it("never asks for money again after a refund, and says what happened to it", () => {
    for (const p of ["paid", "refunded", "partially_refunded"]) {
      expect(paymentSettled(p)).toBe(true);
      expect(orderHead(o("pending_confirmation", { paymentMethod: "online", paymentStatus: p })).waiting).not.toBe("Waiting for your payment");
    }
    expect(["unpaid", "pending", "failed", "partial"].some(paymentSettled)).toBe(false);
    expect([paymentWord("cancelled", "refunded"), paymentWord("cancelled", "unpaid"), paymentWord("confirmed", "unpaid")]).toEqual(["refunded", "not paid", "awaiting payment"]);
  });
});
