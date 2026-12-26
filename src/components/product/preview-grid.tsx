import type { listPreviews } from "@/lib/catalog";
import { ContactForm } from "@/components/contact/contact-form";
import { Sheet } from "@/components/ui/sheet";
import { NoPhoto } from "./no-photo";
import { SampleTag } from "./sample-tag";

export function PreviewGrid({ items, home = false }: { items: Awaited<ReturnType<typeof listPreviews>>; home?: boolean }) {
  if (!items.length) return null;
  return (
    <ul aria-label="Accessory previews" className={home
      ? "reveal mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-6 md:grid-cols-3 lg:grid-cols-4"
      : "mt-3 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3"}>
      {items.map((p, i) => (
        <li key={p.id} className={home && i >= 6 ? "max-lg:hidden" : undefined}>
          <article className="card group relative h-full bg-surface">
            <div className="card-photo relative aspect-square overflow-hidden bg-[var(--stage)]">
              {p.sample ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- bundled, pre-sized WebP */}
                  <img src={p.sample} alt="" width={400} height={400} loading="lazy" className="h-full w-full object-cover" />
                  <SampleTag />
                </>
              ) : <NoPhoto categoryName={p.categoryName} categorySlug={p.categorySlug} caption="Photo coming soon" />}
            </div>
            <div className="flex flex-col items-center gap-1.5 px-3 pb-4 pt-3.5 text-center sm:px-4">
              <h3 className="line-clamp-2 font-sans text-[0.9375rem] font-semibold leading-5 tracking-normal">{p.name}</h3>
              <p className="font-mono text-xs text-muted">Preview</p>
            </div>
            <div className="card-bar z-10">
              <Sheet title="Check availability" triggerLabel={`Ask the shop about ${p.name}`} trigger="Ask the shop" triggerClassName="btn btn-primary w-full !px-1">
                <ContactForm product={p.name} />
              </Sheet>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
