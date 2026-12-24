"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getCartView } from "@/app/actions/checkout";
import { EMPTY_VIEW, withQuantities, type CartView } from "@/lib/domain/cart";
import { useCart } from "./cart-store";

/**
 * Prices and stock for the browser cart, always from the server; quantities and totals follow the customer's taps at once.
 * `loading` stays true until there is something true to show.
 */
export function useCartView() {
  const cart = useCart();
  const [answer, setAnswer] = useState<{ key: string; view: CartView } | null>(null);
  const [failed, setFailed] = useState(false);
  const asked = useRef(false);
  const key = JSON.stringify(cart.lines);
  const empty = cart.ready && cart.lines.length === 0;

  useEffect(() => {
    if (!cart.ready || key === "[]") return;
    let cancelled = false;
    // The first question goes out at once; a run of taps after it asks only once, when the taps stop.
    const t = setTimeout(() => {
      asked.current = true;
      getCartView(JSON.parse(key))
        .then((view) => { if (!cancelled) { setAnswer({ key, view }); setFailed(false); } })
        .catch(() => { if (!cancelled) setFailed(true); });
    }, asked.current ? 250 : 0);
    return () => { cancelled = true; clearTimeout(t); };
  }, [key, cart.ready]);

  const view = useMemo(() => {
    if (empty) return EMPTY_VIEW;
    if (!answer) return null;
    const now = withQuantities(answer.view, cart.lines);
    // The cart holds only products the server has not described yet: that is "loading", not "empty".
    return answer.key !== key && now.lines.length === 0 && now.missing.length === 0 ? null : now;
  }, [answer, cart.lines, empty, key]);

  return { cart, view, loading: view === null && !failed, failed: failed && !empty };
}
