/**
 * Fixit wordmark. The tittle of the last "i" is a small lit square: amber at rest (a light that is on, waiting), green
 * once something is confirmed (state="ok"). One mark for the whole site; no separate symbol.
 */
export function Logo({ className = "", state, size = "md" }: { className?: string; state?: "ok"; size?: "md" | "lg" }) {
  return (
    <span className={`mark ${size === "lg" ? "text-[2rem]" : "text-[1.4rem]"} ${className}`} data-state={state}>
      <span className="sr-only">Fixit</span>
      <span aria-hidden="true">Fix<span className="mark-i">ı</span>t</span>
    </span>
  );
}
