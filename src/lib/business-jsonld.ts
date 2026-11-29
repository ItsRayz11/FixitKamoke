import { site } from "@/config/site";
import type { StoreSettings } from "@/lib/settings";

/**
 * Structured data for the shop itself (homepage only), so search engines can show it as a local business.
 * Only details the owner has entered are included; nothing is guessed. Town, province and country come from the shop's name.
 */
export function businessJsonLd(store: StoreSettings) {
  const url = site.baseUrl;
  const sameAs = [store.facebook, store.instagram, store.tiktok, store.youtube].filter((u): u is string => Boolean(u));
  const business: Record<string, unknown> = {
    "@type": "ElectronicsStore",
    "@id": `${url}/#store`,
    name: site.name,
    description: site.tagline,
    url,
    address: {
      "@type": "PostalAddress",
      ...(store.address ? { streetAddress: store.address } : {}),
      addressLocality: "Kamoki",
      addressRegion: "Punjab",
      addressCountry: "PK",
    },
    currenciesAccepted: site.currency,
  };
  if (store.whatsappNumber) business.telephone = `+${store.whatsappNumber}`;
  if (store.contactEmail) business.email = store.contactEmail;
  if (store.mapsUrl) business.hasMap = store.mapsUrl;
  if (sameAs.length) business.sameAs = sameAs;
  return {
    "@context": "https://schema.org",
    "@graph": [
      business,
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        name: site.name,
        url,
        publisher: { "@id": `${url}/#store` },
        potentialAction: { "@type": "SearchAction", target: `${url}/shop?q={search_term_string}`, "query-input": "required name=search_term_string" },
      },
    ],
  };
}
