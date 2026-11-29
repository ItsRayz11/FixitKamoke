import type { ReactNode } from "react";

export const accField =
  "mt-1 h-12 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-3 text-base transition-[border-color] duration-[var(--dur-fast)] hover:border-[#c9cdc5] focus:border-accent";

export function Msg({ ok, error }: { ok?: string; error?: string }) {
  if (error) return <p role="alert" className="auth-note mb-4 rounded-[var(--radius-sm)] border border-red-200 bg-red-50 p-3 text-sm font-semibold text-danger">{error}</p>;
  if (ok) return <p role="status" className="auth-note mb-4 rounded-[var(--radius-sm)] border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-ok">{ok}</p>;
  return null;
}

export function F({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="font-semibold">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** Submit button. While its KeepForm is sending (the form has aria-busy="true") it shows a spinner and ignores further taps. */
export const Primary = ({ children, danger, wide }: { children: ReactNode; danger?: boolean; wide?: boolean }) => (
  <button className={`auth-submit btn min-h-12 px-6 font-semibold text-white ${wide ? "w-full" : ""} ${danger ? "bg-danger" : "btn-primary"}`}>
    <span aria-hidden="true" className="auth-spinner" />
    {children}
  </button>
);
