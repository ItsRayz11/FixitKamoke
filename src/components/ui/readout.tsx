import type { Product } from "@/lib/catalog";

/**
 * Digits that roll into their value once, like a meter settling on a reading. Each digit is a 0-9 strip set by inline
 * style to its final place, so without JS (or with reduced motion) the value is simply shown. Screen readers get the text.
 */
export function Roll({ value, className = "" }: { value: string; className?: string }) {
  // Digit order (for the 70ms stagger), counted before render so the render stays pure.
  const chars = [...value];
  const order = chars.map((ch, i) => chars.slice(0, i).filter((c) => /\d/.test(c)).length);
  return (
    <>
    <span className="sr-only">{value}</span>
    <span className={`roll ${className}`} aria-hidden="true">
      {chars.map((ch, i) => {
        if (!/\d/.test(ch)) return <span key={i} className="whitespace-pre">{ch}</span>;
        const n = Number(ch);
        return (
          <span key={i}>
            <span className="strip" style={{ transform: `translateY(-${n * 1.2}em)`, ["--d" as string]: order[i] }}>
              {Array.from({ length: 10 }, (_, k) => <span key={k}>{k}</span>)}
            </span>
          </span>
        );
      })}
    </span>
    </>
  );
}

/** Spec names the owner tends to type, mapped to the short label a meter would print. Anything else keeps its own name. */
const SHORT: [RegExp, string][] = [
  [/^(output|power|wattage|watts?)$/i, "Output"],
  [/^(capacity|battery|mah)$/i, "Capacity"],
  [/^(length|cable length)$/i, "Length"],
  [/^(connector|port|ports|type|interface)$/i, "Connector"],
];
const ORDER = ["Output", "Capacity", "Connector", "Length"];

export type Reading = { k: string; v: string };

/**
 * The numbers that matter for a product, read from its real specs and compatible phones: never invented. The few a meter
 * would show come first; at most `max` cells.
 */
export function readingsFor(p: Pick<Product, "specs" | "compatibleDevices">, max = 3): Reading[] {
  const out: Reading[] = [];
  for (const [rawK, v] of Object.entries(p.specs ?? {})) {
    if (!v || String(v).length > 22) continue;
    const k = SHORT.find(([re]) => re.test(rawK.trim()))?.[1] ?? rawK.trim();
    out.push({ k, v: String(v) });
  }
  out.sort((a, b) => (ORDER.indexOf(a.k) + 1 || 99) - (ORDER.indexOf(b.k) + 1 || 99));
  const fits = p.compatibleDevices ?? [];
  if (fits.length > 0) out.push({ k: "Fits", v: fits.length === 1 ? fits[0] : `${fits[0]} +${fits.length - 1}` });
  return out.slice(0, max);
}

/** The readout strip: label above, value below, cells split by the LCD's bezel line. */
export function Readout({ readings, className = "", roll = false }: { readings: Reading[]; className?: string; roll?: boolean }) {
  if (readings.length === 0) return null;
  return (
    <dl className={`readout ${className}`} data-roll={roll ? "" : undefined}>
      {readings.map((r) => (
        <div key={r.k}>
          <dt>{r.k}</dt>
          <dd title={r.v}>{roll && /\d/.test(r.v) ? <Roll value={r.v} /> : r.v}</dd>
        </div>
      ))}
    </dl>
  );
}
