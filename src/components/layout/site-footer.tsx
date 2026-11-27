import Link from "next/link";
import { getStore } from "@/lib/settings";
import { site } from "@/config/site";
import { NewsletterForm } from "./newsletter-form";
import { Logo } from "./logo";

const shop = [
  ["All products", "/shop"],
  ["Book a repair", "/repairs"],
  ["Track an order", "/track"],
  ["Buying guides", "/blog"],
] as const;

const help = [
  ["Shipping & delivery", "/policies/shipping"],
  ["Returns & refunds", "/policies/returns"],
  ["Warranty", "/policies/warranty"],
  ["Privacy", "/policies/privacy"],
  ["Terms", "/policies/terms"],
  ["FAQ", "/faq"],
  ["About Fixit", "/about"],
  ["Contact", "/contact"],
] as const;

const linkCls = "inline-flex min-h-8 items-center text-on-dark-2 transition-colors hover:text-white";

export async function SiteFooter() {
  const store = await getStore();
  const socials = (Object.entries({ facebook: store.facebook, instagram: store.instagram, tiktok: store.tiktok, youtube: store.youtube }).filter(([, v]) => v)) as [string, string][];
  return (
    <footer className="mt-20 bg-ink text-on-dark">
      <div className="container-x grid gap-10 py-12 md:grid-cols-[1.2fr_1fr] md:py-16">
        <div className="max-w-md">
          <Logo />
          <p className="mt-4 text-on-dark-2">{site.tagline}. Accessories at exact prices, repairs that start only after you approve the quote.</p>
          <div className="mt-8"><NewsletterForm /></div>
        </div>
        <div className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3">
          <nav aria-label="Shop">
            <p className="font-medium text-white">Shop</p>
            <ul className="mt-3 space-y-1">
              {shop.map(([l, h]) => <li key={h}><Link href={h} className={linkCls}>{l}</Link></li>)}
            </ul>
          </nav>
          <nav aria-label="Policies">
            <p className="font-medium text-white">Help</p>
            <ul className="mt-3 space-y-1">
              {help.map(([l, h]) => <li key={h}><Link href={h} className={linkCls}>{l}</Link></li>)}
            </ul>
          </nav>
          <div className="col-span-2 sm:col-span-1">
            <p className="font-medium text-white">Visit</p>
            <p className="mt-3 leading-relaxed text-on-dark-2">{store.address ?? "Shop address to be confirmed."}</p>
            {store.openingHours && <p className="mt-2 text-on-dark-2">{store.openingHours}</p>}
            {socials.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
                {socials.map(([n, u]) => (
                  <li key={n}><a href={u} target="_blank" rel="noopener noreferrer" className={`${linkCls} capitalize underline decoration-white/30 underline-offset-4`}>{n}</a></li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container-x py-5 text-sm text-on-dark-2">© {new Date().getFullYear()} Fixit, Kamoki</p>
      </div>
    </footer>
  );
}
