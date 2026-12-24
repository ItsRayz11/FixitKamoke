import { site } from "@/config/site";
import type { Metadata } from "next";
import Link from "next/link";
import { getStore } from "@/lib/settings";
import { whatsappLink } from "@/lib/whatsapp";
import { cloudinaryConfig } from "@/lib/cloudinary";
import { RepairForm } from "@/components/repairs/repair-form";
import { TrackView } from "@/components/analytics/track-view";
import { RepairJourney } from "@/components/repairs/repair-journey";
import { Icon, WhatsAppMark } from "@/components/ui/icon";

// Cached for everyone (ISR), refreshed at most hourly and at once after admin changes (refreshStorefront).
export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Mobile phone repair",
  description: "Request a phone repair from Fixit in Kamoki. Tell us the model and the problem and we will review it and contact you with next steps.",
  alternates: { canonical: "/repairs" },
};

export default async function RepairsPage() {
  const store = await getStore();
  const wa = whatsappLink({ kind: "repair" }, store.whatsappNumber);
  return (
    <>
      {/* Photo and promise: the repair is a reading that waits for the customer's yes. */}
      <section className="container-x grid gap-8 pb-10 pt-6 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-14 lg:pb-14">
        <div>
          <h1 className="text-[2.75rem] leading-[0.92] sm:text-[4.5rem] lg:text-[5rem]">Get a repair quote.</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-text-2">Tell us your phone and what is wrong. We review every request, then contact you with an estimate or the next step. Nothing is booked or charged by sending this form.</p>
          <p className="mt-6 flex items-center gap-3 text-sm font-medium text-text-2"><span aria-hidden="true" className="lamp" />No work starts until you approve the price.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#req" className="btn btn-primary !min-h-12 sm:px-6">Start your request</a>
            {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-ti !min-h-12 sm:px-6"><WhatsAppMark size={18} />Ask on WhatsApp first</a>}
          </div>
        </div>
        <div className="relative aspect-[3/2] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- sized in advance; the box reserves the space */}
          <img src="/images/kinds/technician.webp" alt="A technician checking a phone's parts under a magnifier" width={1000} height={1000} fetchPriority="high" decoding="async" className="h-full w-full object-cover object-[50%_30%]" />
        </div>
      </section>

      <TrackView event="repair_start" />
      <section className="border-y border-line bg-surface py-12 sm:py-16" aria-labelledby="how">
        <div className="container-x">
          <h2 id="how" className="section-title mb-9 sm:mb-12">From your message to a working phone</h2>
          <RepairJourney />
        </div>
      </section>
      <div className="container-x grid gap-10 py-10 lg:grid-cols-[1fr_340px]">
        <section aria-labelledby="req">
          <h2 id="req" className="section-title scroll-mt-28">Request a repair</h2>
          <div className="mt-5 border border-line bg-surface p-5 sm:p-7"><RepairForm services={store.repairServices} canUpload={cloudinaryConfig() !== null} /></div>
          <p className="mt-4 text-sm"><Link href="/repairs/track" className="font-medium underline underline-offset-4">Already sent a request? Check its status</Link></p>
        </section>

        <aside className="space-y-6">
          {store.repairServices.length > 0 && (
            <section aria-labelledby="svc"><h2 id="svc" className="text-lg">Repairs we offer</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.9375rem] text-text-2">{store.repairServices.map((s) => <li key={s}>{s}</li>)}</ul></section>
          )}
          <section aria-labelledby="before" className="border border-line bg-surface p-5"><h2 id="before" className="text-lg">Before you bring it in</h2>
            <ul className="mt-3 space-y-2.5 text-[0.9375rem] leading-snug text-text-2">
              {["Back up your photos and contacts if the phone still turns on.", "Take out your SIM and memory card.", "Sign out of accounts you do not want left open.", "If it fell in water, switch it off and do not charge it."].map((t) => (
                <li key={t} className="flex gap-2.5"><Icon name="check" size={16} className="mt-0.5 flex-none text-ok" />{t}</li>
              ))}
            </ul></section>
          <section aria-labelledby="price"><h2 id="price" className="text-lg">About the price</h2>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-text-2">An estimate is not a final price. We confirm the price with you before work starts, and you decide whether to go ahead.</p></section>
          <section aria-labelledby="visit"><h2 id="visit" className="text-lg">Visit the shop</h2>
            <p className="mt-2 text-sm text-muted">{store.address ?? site.area}</p>
            {store.openingHours && <p className="text-sm text-muted">{store.openingHours}</p>}
          </section>
        </aside>
      </div>
    </>
  );
}
