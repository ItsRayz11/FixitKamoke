"use client";

import { useEffect, useRef } from "react";
import { MAX_QTY, useCart, type AddedItem } from "./cart-store";

/**
 * Quick add used on product cards and in the quick view. Once the product is in the cart the button becomes − 1 +, so the
 * quantity is changed where it was added. The product page has its own richer control (finish choice, purchase bar).
 */
export function AddToCartButton({ productId, name, image, disabled, max }: { productId: string; name: string; image?: AddedItem["image"]; disabled?: boolean; max: number }) {
  const { add, step, lines, ready } = useCart();
  const inCart = ready ? lines.find((l) => l.productId === productId)?.quantity ?? 0 : 0;
  const stepping = inCart > 0 && !disabled;
  const full = inCart >= Math.min(max, MAX_QTY);

  // The button just pressed is replaced by another one: hand the focus over, only for the control that was used.
  const addBtn = useRef<HTMLButtonElement>(null);
  const plusBtn = useRef<HTMLButtonElement>(null);
  const used = useRef(false);
  useEffect(() => {
    if (!used.current) return;
    used.current = false;
    (stepping ? plusBtn : addBtn).current?.focus({ preventScroll: true });
  }, [stepping]);

  if (!stepping) {
    return (
      <button ref={addBtn} type="button" className="btn btn-primary w-full" disabled={!ready || disabled} onClick={() => { used.current = true; add(productId, 1, { name, image }); }}>
        {disabled ? "Out of stock" : "Add to cart"}
      </button>
    );
  }
  return (
    <div role="group" aria-label={`${name} in your cart`} className="stepper swap-fade">
      <button type="button" aria-label={inCart === 1 ? `Remove from cart: ${name}` : `Remove one: ${name}`} onClick={() => { if (inCart === 1) used.current = true; step(productId, -1, max); }}>−</button>
      <p aria-live="polite"><span className="tabular font-mono text-[0.9375rem] font-medium">{inCart}</span> <small>{full ? "max" : "in cart"}</small></p>
      <button ref={plusBtn} type="button" aria-label={`Add one more: ${name}`} aria-disabled={full} onClick={() => step(productId, 1, max)}>+</button>
    </div>
  );
}
