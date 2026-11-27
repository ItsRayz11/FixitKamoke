import { availability } from "@/lib/domain/availability";

/** Real availability from the stock count, as a status dot and a quiet label. "Only N left" appears only when N is genuinely 3 or fewer. */
export function StockBadge({ stock }: { stock: number }) {
  const a = availability(stock);
  const map = {
    in_stock: ["In stock", "text-ok"],
    low_stock: [`Only ${stock} left`, "text-warn"],
    out_of_stock: ["Out of stock", "text-muted"],
  } as const;
  const [label, dot] = map[a];
  return (
    <span className="inline-flex items-center gap-2 text-sm text-text-2">
      <span className={`dot ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
}
