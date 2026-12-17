import type { ReactNode } from "react";

/** A status as the site shows one: a small light (amber waiting, green good, red ended badly, off closed) and its words. */
export function StatusLamp({ state, children, className = "", testId }: { state?: "ok" | "off" | "bad"; children: ReactNode; className?: string; testId?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-semibold ${className}`} data-testid={testId}>
      <span aria-hidden="true" className="lamp" data-state={state} />
      {children}
    </span>
  );
}
