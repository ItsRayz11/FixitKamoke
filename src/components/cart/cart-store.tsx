"use client";

import { useMemo, useSyncExternalStore } from "react";
import { nextQuantity } from "@/lib/domain/cart";
import { track } from "@/lib/track";

/** The browser cart only stores product ids and quantities. Prices and stock are always re-read on the server. */
interface CartLine { productId: string; quantity: number }

/** What the confirmation shows. A new object for every add, so adding the same product twice shows it again. */
export interface AddedItem { name: string; image?: { url: string; sample?: boolean } | null }

interface CartApi {
  lines: CartLine[];
  count: number;
  ready: boolean;
  lastAdded: AddedItem | null;
  sheetOpen: boolean;
  /** `item` says what to show in the confirmation; without it the add is silent. */
  add: (productId: string, quantity?: number, item?: AddedItem) => void;
  /** One more or one fewer, counted from the cart as it is now (not as last drawn), so fast taps all count. `most` is the stock. */
  step: (productId: string, by: 1 | -1, most: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  dismissToast: () => void;
  openSheet: () => void;
  closeSheet: () => void;
}

const KEY = "fixit.cart.v1";
export const MAX_QTY = 50;
// One id the server cannot read would make it refuse the whole cart, so a damaged line is dropped here.
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const EMPTY: CartLine[] = [];

function load(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw)
      ? raw.filter((l) => typeof l?.productId === "string" && UUID.test(l.productId) && Number.isInteger(l?.quantity) && l.quantity > 0)
          .slice(0, 50).map((l) => ({ productId: l.productId, quantity: Math.min(MAX_QTY, l.quantity) }))
      : EMPTY;
  } catch {
    return EMPTY;
  }
}

// Module-level external store, shared by every component and synced across tabs.
let lines: CartLine[] | null = null;
let lastAdded: (AddedItem & { productId: string }) | null = null;
let sheetOpen = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const getLines = () => (lines ??= load());

function commit(next: CartLine[]) {
  lines = next;
  if (lastAdded && !next.some((l) => l.productId === lastAdded?.productId)) lastAdded = null; // taken out again: "added" is no longer true
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable: cart lasts for this page view */ }
  emit();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) { lines = load(); emit(); }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

const actions = {
  add(productId: string, quantity = 1, item?: AddedItem) {
    const cur = getLines();
    const found = cur.find((l) => l.productId === productId);
    commit(found
      ? cur.map((l) => (l.productId === productId ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + quantity) } : l))
      : [...cur, { productId, quantity: Math.min(MAX_QTY, quantity) }]);
    track("add_to_cart");
    if (item) { lastAdded = { ...item, productId }; emit(); }
  },
  step(productId: string, by: 1 | -1, most: number) {
    const cur = getLines();
    const now = cur.find((l) => l.productId === productId)?.quantity;
    if (now === undefined) return;
    const quantity = nextQuantity(now, by, Math.min(most, MAX_QTY));
    if (quantity === now) return;
    commit(quantity < 1 ? cur.filter((l) => l.productId !== productId) : cur.map((l) => (l.productId === productId ? { ...l, quantity } : l)));
  },
  remove(productId: string) { commit(getLines().filter((l) => l.productId !== productId)); },
  clear() { commit([]); },
  dismissToast() { if (lastAdded) { lastAdded = null; emit(); } },
  openSheet() { sheetOpen = true; lastAdded = null; emit(); },
  closeSheet() { if (sheetOpen) { sheetOpen = false; emit(); } },
};

const noopSubscribe = () => () => {};

export function useCart(): CartApi {
  const current = useSyncExternalStore(subscribe, getLines, () => EMPTY);
  const toast = useSyncExternalStore(subscribe, () => lastAdded, () => null);
  const sheet = useSyncExternalStore(subscribe, () => sheetOpen, () => false);
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  return useMemo(
    () => ({ lines: current, count: current.reduce((s, l) => s + l.quantity, 0), ready, lastAdded: toast, sheetOpen: sheet, ...actions }),
    [current, ready, toast, sheet],
  );
}
