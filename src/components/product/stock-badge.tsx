import { availability } from "@/lib/domain/availability";

/** Real availability from the stock count, as the status light and a quiet label. "Only N left" appears only when N is genuinely 3 or fewer. */
export function StockBadge({ stock }: { stock: number }) {
  const a = availability(stock);
  const map = {
    in_stock: ["In stock", "ok"],
    low_stock: [`Only ${stock} left`, undefined],
    out_of_stock: ["Out of stock", "off"],
  } as const;
  const [label, state] = map[a];
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium text-text-2">
      <span className="lamp" data-state={state} aria-hidden="true" />
      {label}
    </span>
  );
}
