"use client";

import { useSyncExternalStore } from "react";

/** Mirrors SIGNED_IN_HINT in lib/auth/session.ts (that module is server-only). */
const HINT = "fixit_signed_in";

const read = () => document.cookie.split("; ").some((c) => c === `${HINT}=1`);
// Cookies have no change event; signing in or out always navigates, which re-reads on the next render.
const subscribe = () => () => {};

/**
 * Whether this browser has a customer session, from the readable hint cookie. False during server rendering, so cached
 * pages are the same for everyone and the header settles on the right words after hydration.
 */
export function useSignedIn(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
