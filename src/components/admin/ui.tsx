import type { ReactNode } from "react";

export const inputCls = "mt-1 h-11 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-3 text-sm";

export function Banner({ ok, error }: { ok?: string; error?: string }) {
  if (error) return <p role="alert" className="mb-4 rounded-[var(--radius-sm)] bg-[#fbe9e5] p-3 text-sm font-semibold text-danger"><span aria-hidden="true" className="lamp mr-2.5 align-middle" data-state="bad" />{error}</p>;
  if (ok) return <p role="status" className="mb-4 rounded-[var(--radius-sm)] bg-green-pale p-3 text-sm font-semibold text-ok"><span aria-hidden="true" className="lamp mr-2.5 align-middle" data-state="ok" />{ok}</p>;
  return null;
}

export function Field({ label, id, hint, children }: { label: string; id: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Submit({ children, danger }: { children: ReactNode; danger?: boolean }) {
  return <button className={`btn !min-h-11 !px-5 text-sm ${danger ? "bg-danger text-white hover:opacity-90" : "btn-primary"}`}>{children}</button>;
}

export function Card({ title, children, id }: { title?: string; children: ReactNode; id?: string }) {
  return (
    <section aria-labelledby={id} className="border border-line bg-surface p-4 sm:p-5">
      {title && <h2 id={id} className="font-bold">{title}</h2>}
      {children}
    </section>
  );
}

export const th = "px-3 py-2 text-left font-mono text-[0.6875rem] font-normal uppercase tracking-[0.06em] text-muted";
export const td = "px-3 py-2 text-sm";
/** Money and counts: right-aligned with even-width digits so columns line up. */
export const thNum = "px-3 py-2 text-right font-mono text-[0.6875rem] font-normal uppercase tracking-[0.06em] text-muted";
export const tdNum = "tabular px-3 py-2 text-right font-mono text-[0.8125rem]";

const LAMP: Record<"ok" | "muted" | "warn" | "danger", "ok" | "off" | "bad" | undefined> = { ok: "ok", muted: "off", warn: undefined, danger: "bad" };
/** A short status word with its light (Active, Draft, Archived and the like), the same language as the storefront. */
export function Pill({ tone = "muted", children }: { tone?: keyof typeof LAMP; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap text-xs font-medium ${tone === "danger" ? "text-danger" : tone === "muted" ? "text-muted" : "text-text"}`}>
      <span aria-hidden="true" className="lamp !h-[5px] !w-4" data-state={LAMP[tone]} />{children}
    </span>
  );
}

export const fmtDate = (d: Date | string) => new Date(d).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });
