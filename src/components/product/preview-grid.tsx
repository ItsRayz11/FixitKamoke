import type { listPreviews } from "@/lib/catalog";
import { ContactForm } from "@/components/contact/contact-form";
import { Sheet } from "@/components/ui/sheet";
import { NoPhoto } from "./no-photo";
import { SampleTag } from "./sample-tag";

export function PreviewGrid({ items }: { items: Awaited<ReturnType<typeof listPreviews>> }) {
  if (!items.length) return null;
  return (
    <section className="mt-6 border-t border-line pt-5" aria-label="Accessory previews">
      <h2 className="text-2xl">Accessory previews</h2>
      <p className="mt-1 text-sm text-text-2">Ask us for the price and availability.</p>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
        {items.map((p) => (
          <li key={p.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface">
            <div className="relative aspect-square overflow-hidden bg-[var(--stage)]">
              {p.sample ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- bundled, pre-sized WebP */}
                  <img src={p.sample} alt="" width={400} height={400} loading="lazy" className="h-full w-full object-cover" />
                  <SampleTag />
                </>
              ) : <NoPhoto categoryName={p.categoryName} categorySlug={p.categorySlug} />}
            </div>
            <h3 className="flex-1 p-3 text-sm leading-snug [overflow-wrap:anywhere] sm:p-4 sm:text-lg">{p.name}</h3>
            <Sheet title="Check availability" triggerLabel={`Ask about ${p.name}`} trigger="Ask the shop" triggerClassName="btn btn-ti m-2 !px-1 text-sm sm:m-3">
              <ContactForm product={p.name} />
            </Sheet>
          </li>
        ))}
      </ul>
    </section>
  );
}
