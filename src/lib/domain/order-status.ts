export const STATUS_LABEL: Record<string, string> = {
  pending_confirmation: "Received, awaiting confirmation",
  confirmed: "Confirmed",
  processing: "Being prepared",
  packed: "Packed, ready to send",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  rejected: "Could not be accepted",
  failed_delivery: "Delivery attempt failed",
  return_requested: "Return requested",
  returned: "Returned",
};

/**
 * The status light for an order (the site's lamp): amber while it waits on someone, green once it is moving or done,
 * red when it ended badly, off when it is closed and returned. Undefined means the default amber.
 */
export function orderLamp(status: string): "ok" | "off" | "bad" | undefined {
  if (status === "cancelled" || status === "rejected") return "bad";
  if (status === "pending_confirmation" || status === "failed_delivery" || status === "return_requested") return undefined;
  if (status === "returned") return "off";
  return "ok";
}
