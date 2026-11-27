import { formatPKR } from "@/lib/domain/money";
import { percentOff } from "@/lib/domain/sale";
import { SaleTimer } from "@/components/ui/sale-timer";

/**
 * A price in PKR. `tag` renders it on the punched price tag (the site's signature), for the few places where the price
 * is the point of the block: the hero product and the product page.
 */
export function Price({ price, salePrice, size = "md", saleMsLeft = null, tag = false }: { price: number; salePrice: number | null; size?: "md" | "lg"; saleMsLeft?: number | null; tag?: boolean }) {
  const cls = size === "lg" ? "text-2xl" : "text-base";
  const pct = percentOff(price, salePrice);
  const onSale = salePrice !== null && salePrice < price;
  const now = (
    <span className={`${cls} tabular font-semibold ${tag ? "" : "text-text"}`}>
      {onSale && <span className="sr-only">Sale price </span>}
      {formatPKR(onSale ? salePrice! : price)}
    </span>
  );
  const main = tag ? <span className="tag">{now}</span> : now;
  if (!onSale) return main;
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2 gap-y-1">
      {main}
      <span className="tabular text-sm text-muted line-through">
        <span className="sr-only">Original price </span>
        {formatPKR(price)}
      </span>
      {pct !== null && <span className="tabular text-sm font-medium text-accent" data-testid="percent-off">−{pct}%<span className="sr-only"> off</span></span>}
      {saleMsLeft !== null && <span className="basis-full"><SaleTimer msLeft={saleMsLeft} /></span>}
    </span>
  );
}
