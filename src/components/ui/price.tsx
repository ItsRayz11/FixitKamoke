"use client";

import { formatPKR } from "@/lib/domain/money";
import { percentOff } from "@/lib/domain/sale";
import { SaleTimer } from "@/components/ui/sale-timer";
import { usePassed } from "@/components/ui/until";

/**
 * A price in PKR, in the readout's mono face: it is a reading, exact to the rupee. On sale: the struck price and the real
 * percentage beside it, and a countdown when the owner switched one on. `size="xl"` is the product page and the hero.
 */
export function Price({ price, salePrice, size = "md", saleEndsAt = null, saleCountdown = false }: {
  price: number; salePrice: number | null; size?: "md" | "lg" | "xl"; saleEndsAt?: number | null; saleCountdown?: boolean; tag?: boolean;
}) {
  // A cached page can outlive its sale: once the end passes, show the regular price, as checkout will charge.
  const ended = usePassed(saleEndsAt);
  const cls = size === "xl" ? "text-[2rem] leading-none tracking-[-0.03em]" : size === "lg" ? "text-2xl" : "text-[0.9375rem]";
  const live = ended ? null : salePrice;
  const pct = percentOff(price, live);
  const onSale = live !== null && live < price;
  const now = (
    <span className={`${cls} tabular font-mono font-medium text-text`}>
      {onSale && <span className="sr-only">Sale price </span>}
      <span className="text-[0.62em] text-muted">Rs. </span>{(onSale ? live! : price).toLocaleString("en-PK")}
    </span>
  );
  if (!onSale) return now;
  return (
    <span className="inline-flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1">
      {now}
      <span className="tabular font-mono text-xs text-muted line-through">
        <span className="sr-only">Original price </span>
        {formatPKR(price)}
      </span>
      {pct !== null && <span className="tabular font-mono text-xs font-semibold text-accent" data-testid="percent-off">−{pct}%<span className="sr-only"> off</span></span>}
      {saleEndsAt !== null && saleCountdown && <span className="basis-full"><SaleTimer endsAt={saleEndsAt} /></span>}
    </span>
  );
}
