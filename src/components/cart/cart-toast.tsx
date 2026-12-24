"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { optimizeImageUrl } from "@/lib/domain/images";
import { useCart } from "./cart-store";

const STAYS_MS = 6000;

/**
 * Add-to-cart confirmation: the product's picture, what was added, and the two next steps (look at the cart, or pay).
 * It leaves by itself, but not while it is pointed at or holds the focus.
 * Enter/exit are CSS animations (transform + opacity only, see .cart-toast-in/-out in globals.css), so no animation library
 * ships on every storefront page. Reduced motion shortens them to nothing via the global rule.
 * On product pages it sits above the fixed purchase bar (see .cart-confirm in globals.css).
 */
export function CartToast() {
  const { lastAdded, dismissToast, openSheet, count } = useCart();
  const onCartPage = usePathname() === "/cart";
  // Keep the last message on screen while it plays its exit animation, then drop it.
  const [shown, setShown] = useState(lastAdded);
  const [prev, setPrev] = useState(lastAdded);
  if (lastAdded !== prev) {
    setPrev(lastAdded);
    if (lastAdded) setShown(lastAdded);
  }
  const leaving = !lastAdded && shown !== null;

  const [pointed, setPointed] = useState(false);
  const [focused, setFocused] = useState(false);
  const cameFrom = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!lastAdded || pointed || focused) return;
    const t = setTimeout(dismissToast, STAYS_MS);
    return () => clearTimeout(t);
  }, [lastAdded, pointed, focused, dismissToast]);
  const gone = () => { setShown(null); setPointed(false); setFocused(false); };

  return (
    <div aria-live="polite" role="status" className="cart-confirm pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3">
      {shown && (
        <div
          onAnimationEnd={(e) => { if (leaving && e.target === e.currentTarget) gone(); }}
          onPointerEnter={(e) => { if (e.pointerType === "mouse") setPointed(true); }}
          onPointerLeave={() => setPointed(false)}
          onFocus={(e) => {
            if (e.currentTarget.contains(e.relatedTarget)) return;
            cameFrom.current = e.relatedTarget instanceof HTMLElement ? e.relatedTarget : null;
            setFocused(true);
          }}
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}
          className={`${leaving ? "cart-toast-out" : "cart-toast-in pointer-events-auto"} glass-panel-dark w-full max-w-md rounded-[var(--radius-lg)] p-3.5 text-sm shadow-[var(--shadow-pop)]`}
        >
          <div className="flex items-start gap-3">
            <span className="relative flex-none">
              {shown.image && (
                // eslint-disable-next-line @next/next/no-img-element -- owner-supplied remote URL; fixed size
                <img src={optimizeImageUrl(shown.image.url, 160)} alt="" width={52} height={52} className={`h-[52px] w-[52px] rounded-[var(--radius-sm)] bg-[var(--stage)] ${shown.image.sample ? "object-cover" : "object-contain p-0.5"}`} />
              )}
              <span aria-hidden="true" className={`check-pop inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#8fd6b4] text-ink ${shown.image ? "absolute -bottom-1.5 -right-1.5" : "mt-0.5"}`}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </span>
            </span>
            <p className="min-w-0 flex-1 leading-snug">
              <span className="line-clamp-2">Added “{shown.name}” to cart</span>
              <span className="mt-0.5 block text-sm text-on-dark-2">{count} item{count === 1 ? "" : "s"} in your cart{shown.image?.sample && " · sample photo"}</span>
            </p>
            <button type="button" onClick={() => { if (cameFrom.current?.isConnected) cameFrom.current.focus({ preventScroll: true }); dismissToast(); }} aria-label="Dismiss" className="-mr-1 -mt-1 inline-flex min-h-11 min-w-11 items-center justify-center text-xl leading-none text-on-dark-2 hover:text-white">×</button>
          </div>
          {!onCartPage && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={openSheet} className="btn btn-glass !min-h-11">View cart</button>
              <Link href="/checkout" onClick={dismissToast} className="btn btn-light !min-h-11">Checkout</Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
