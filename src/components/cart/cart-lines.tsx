"use client";

import Link from "next/link";
import { useRef } from "react";
import { Roll } from "@/components/ui/readout";
import { formatPKR } from "@/lib/domain/money";
import { optimizeImageUrl } from "@/lib/domain/images";
import type { CartView } from "@/lib/domain/cart";
import { MAX_QTY, useCart } from "./cart-store";

/** What is in the cart, with its controls: boxed rows on the cart page, plain rows in the cart sheet. */
export function CartLines({ view, inSheet = false, onNavigate }: { view: CartView; inSheet?: boolean; onNavigate?: () => void }) {
  const cart = useCart();
  const list = useRef<HTMLUListElement>(null);
  // The button that had the focus goes with its row, so the list takes it: a keyboard user is not sent back to the top.
  const drop = (id: string) => { cart.remove(id); list.current?.focus({ preventScroll: true }); };
  return (
    <>
      {view.missing.length > 0 && (
        <div role="alert" className="mb-3 rounded-[var(--radius-sm)] bg-amber-pale p-3 text-sm text-warn">
          {view.missing.length === 1 ? "1 item is" : `${view.missing.length} items are`} no longer available.{" "}
          <button type="button" className="min-h-11 font-semibold underline" onClick={() => view.missing.forEach((id) => cart.remove(id))}>Remove</button>
        </div>
      )}
      <ul ref={list} tabIndex={-1} aria-label="Items in your cart" className={`focus:outline-none ${inSheet ? "divide-y divide-line" : "space-y-3"}`}>
        {view.lines.map((l) => {
          const full = l.quantity >= Math.min(l.stock, MAX_QTY);
          return (
            <li key={l.productId} className={inSheet ? "flex gap-3 py-3.5" : "flex flex-wrap gap-3 border border-line bg-surface p-3 sm:gap-4 sm:p-4"} data-testid="cart-line">
              <div className={`stage shrink-0 overflow-hidden !border-0 ${inSheet ? "h-16 w-16" : "h-20 w-20"}`}>
                {!l.image && <span className="flex h-full items-center justify-center text-center text-xs leading-tight text-muted">No photo yet</span>}
                {l.image && (
                  // eslint-disable-next-line @next/next/no-img-element -- owner-supplied remote URL
                  <img src={optimizeImageUrl(l.image, 160)} alt="" width={80} height={80} className={`h-full w-full ${l.sampleImage ? "object-cover" : "object-contain p-1"}`} />
                )}
              </div>
              <div className={`min-w-0 flex-1 ${inSheet ? "" : "basis-40"}`}>
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/product/${l.slug}`} onClick={onNavigate} className="min-w-0 break-words font-semibold leading-snug underline-offset-4 hover:underline">{l.name}</Link>
                  {inSheet && <p className="whitespace-nowrap font-mono text-sm font-medium">{formatPKR(l.lineTotal)}</p>}
                </div>
                <p className="font-mono text-xs text-muted">{formatPKR(l.unitPrice)} each</p>
                {l.sampleImage && <p className="text-xs text-muted">Sample photo</p>}
                {l.problem && <p role="alert" className="mt-1 text-sm font-semibold text-danger">{l.problem}. {l.stock <= 0 ? "Please remove it." : "Please adjust the quantity."}</p>}
                <div className="mt-2 flex items-center gap-3">
                  <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-line-strong" role="group" aria-label={`Quantity for ${l.name}`}>
                    <button type="button" className="min-h-11 w-11 text-lg" aria-label="Decrease quantity" onClick={() => (l.quantity > 1 ? cart.step(l.productId, -1, l.stock) : drop(l.productId))}>−</button>
                    <span className="w-8 text-center font-mono text-sm font-medium"><Roll value={String(l.quantity)} /></span>
                    <button type="button" className="min-h-11 w-11 text-lg aria-disabled:cursor-not-allowed aria-disabled:text-muted aria-disabled:opacity-50" aria-label="Increase quantity" aria-disabled={full} onClick={() => cart.step(l.productId, 1, l.stock)}>+</button>
                  </div>
                  <button type="button" className="min-h-11 text-sm font-semibold text-danger underline" onClick={() => drop(l.productId)}>Remove</button>
                </div>
              </div>
              {!inSheet && <p className="basis-full text-right font-mono text-sm font-medium sm:basis-auto sm:text-base">{formatPKR(l.lineTotal)}</p>}
            </li>
          );
        })}
      </ul>
    </>
  );
}
