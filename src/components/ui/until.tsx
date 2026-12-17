"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * True once `at` (epoch ms) has passed, by this browser's clock. Pages are cached, so a copy built while something was
 * true (a sale running) can still be served after it stopped being true; this lets the browser catch up.
 */
export function usePassed(at: number | null): boolean {
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    if (at === null) return;
    const left = Math.max(0, at - Date.now());
    if (left > 2_147_000_000) return; // beyond setTimeout's range (~24 days); the page is rebuilt long before then
    const t = setTimeout(() => setPassed(true), left);
    return () => clearTimeout(t);
  }, [at]);
  return passed;
}

/** Shows its children until `at` passes, such as an offer whose sale has ended. */
export function Until({ at, children }: { at: number | null; children: ReactNode }) {
  return usePassed(at) ? null : <>{children}</>;
}
