"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Sheet } from "@/components/ui/sheet";
import { cartBlocked } from "@/lib/domain/cart";
import { formatPKR } from "@/lib/domain/money";
import { trackCartView } from "@/lib/track";
import { CartLines } from "./cart-lines";
import { useCart } from "./cart-store";
import { useCartView } from "./use-cart-view";

/** The cart over the page the customer is on: from the bottom on phones, a panel on the right from 768 px. /cart stays the full page. */
export function CartSheet() {
  const { sheetOpen, openSheet, closeSheet } = useCart();
  const pathname = usePathname();
  useEffect(() => { closeSheet(); }, [pathname, closeSheet]);
  return (
    <Sheet open={sheetOpen} onOpenChange={(o) => (o ? openSheet() : closeSheet())} title="Your cart" fill returnFocusId="header-cart">
      <SheetCart close={closeSheet} />
    </Sheet>
  );
}

/** Mounted only while the sheet is open, so a page view on its own never asks the server for the cart. */
function SheetCart({ close }: { close: () => void }) {
  const { cart, view, loading, failed } = useCartView();
  useEffect(() => { trackCartView(); }, []);

  if (cart.lines.length === 0) {
    return (
      <div className="pb-2">
        <p className="text-text-2">Your cart is empty.</p>
        <Link href="/shop" onClick={close} className="btn btn-primary mt-4 w-full !min-h-12">Browse the shop</Link>
      </div>
    );
  }
  return (
    <>
      <div className="-mx-5 min-h-0 flex-auto overflow-y-auto overscroll-contain px-5 [@media(max-height:500px)]:flex-none">
        {failed && <p role="alert" className="mb-3 rounded-[var(--radius-sm)] bg-[#fbe9e5] p-3 text-sm text-danger">We could not load current prices. Please check your connection and open the cart again.</p>}
        {loading && <div className="space-y-3" aria-busy="true" role="status" aria-label="Loading cart">{cart.lines.slice(0, 3).map((l) => <div key={l.productId} className="skeleton h-24" />)}</div>}
        {view && <CartLines view={view} inSheet onNavigate={close} />}
      </div>
      <div className="flex-none border-t border-line pt-4">
        {view && view.saleSavings > 0 && <p className="mb-1 flex justify-between text-sm text-ok"><span>Sale savings</span><strong className="font-mono font-medium">−{formatPKR(view.saleSavings)}</strong></p>}
        <p className="flex items-baseline justify-between"><span>Subtotal</span><strong className="font-mono text-lg font-medium" data-testid="sheet-subtotal">{view ? formatPKR(view.subtotal) : "…"}</strong></p>
        <p className="mt-0.5 text-xs text-muted">Delivery is added at checkout, once you enter your city.</p>
        {/* Until the server has answered, nobody knows whether this cart can be ordered. */}
        {!view
          ? <button type="button" disabled className="btn btn-primary mt-3 w-full !min-h-12">{failed ? "Checkout" : "Checking prices"}</button>
          : cartBlocked(view)
          ? <p className="mt-3 text-sm font-semibold text-danger">Fix the items above to continue.</p>
          : <Link href="/checkout" onClick={close} className="btn btn-primary mt-3 w-full !min-h-12">Checkout</Link>}
        <Link href="/cart" onClick={close} className="mt-1 flex min-h-11 items-center justify-center text-sm font-semibold underline underline-offset-4">See full cart</Link>
      </div>
    </>
  );
}
