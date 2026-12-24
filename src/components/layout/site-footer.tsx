import Link from "next/link";
import { getStore } from "@/lib/settings";
import { site } from "@/config/site";
import { whatsappLink } from "@/lib/whatsapp";
import { NewsletterForm } from "./newsletter-form";
import { Logo } from "./logo";

const shop = [
  ["All products", "/shop"],
  ["Get a repair quote", "/repairs"],
  ["Track an order", "/track"],
  ["Compare", "/compare"],
  ["Buying guides", "/blog"],
] as const;

const help = [
  ["Delivery", "/policies/shipping"],
  ["Returns and refunds", "/policies/returns"],
  ["Warranty", "/policies/warranty"],
  ["Questions", "/faq"],
  ["About Fixit", "/about"],
  ["Contact", "/contact"],
] as const;

const legal = [["Privacy", "/policies/privacy"], ["Terms", "/policies/terms"]] as const;

const head = "text-xs font-semibold uppercase leading-[1.4] tracking-[0.1em] text-muted";
const linkCls = "text-sm leading-[21px] text-text-2 transition-colors duration-500 ease-[cubic-bezier(.12,.23,.17,.99)] hover:text-text";

/**
 * From ref-227 #12, on the counter's light plastic: four plain columns, one lit sign as the only colour (the status light
 * beside "Open on WhatsApp", a plain link here: the header and the home page's last section already carry the big buttons), a bottom line under a hairline. Its giant name is left out on purpose (a habit, not a reason).
 */
export async function SiteFooter({ hasGuides = true }: { hasGuides?: boolean }) {
  const store = await getStore();
  const wa = whatsappLink({ kind: "general" }, store.whatsappNumber);
  const socials = (Object.entries({ Facebook: store.facebook, Instagram: store.instagram, TikTok: store.tiktok, YouTube: store.youtube }).filter(([, v]) => v)) as [string, string][];
  return (
    <footer className="mt-24 border-t border-line bg-raised">
      <div className="container-x flex flex-col gap-9 pb-9 pt-16 md:gap-12 md:pb-12 md:pt-24">
        <div className="grid gap-8 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4 lg:gap-8">
          <div className="flex flex-col items-start gap-2.5">
            <h2 className={head}>Visit</h2>
            <p className="text-sm leading-[21px] text-text-2">{store.address ?? site.area}</p>
            {store.openingHours && <p className="text-sm leading-[21px] text-text-2">{store.openingHours}</p>}
            {store.mapsUrl && <a href={store.mapsUrl} target="_blank" rel="noopener noreferrer" className={`${linkCls} underline underline-offset-[3px]`}>Directions</a>}
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className={`${linkCls} inline-flex min-h-11 items-center gap-2.5 font-semibold !text-text underline underline-offset-[3px]`}>
                <span aria-hidden="true" className="lamp" data-state="ok" />Open on WhatsApp
              </a>
            )}
          </div>
          <nav aria-label="Shop" className="flex flex-col items-start gap-2.5">
            <h2 className={head}>Shop</h2>
            {shop.filter(([, h]) => hasGuides || h !== "/blog").map(([l, h]) => <Link key={h} href={h} className={linkCls}>{l}</Link>)}
          </nav>
          <nav aria-label="Help" className="flex flex-col items-start gap-2.5">
            <h2 className={head}>Help</h2>
            {help.map(([l, h]) => <Link key={h} href={h} className={linkCls}>{l}</Link>)}
            {socials.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer" className={linkCls}>{n}</a>)}
          </nav>
          <div>
            <h2 className={head}>Offers by email</h2>
            <div className="mt-2.5"><NewsletterForm /></div>
          </div>
        </div>
        <div className="flex flex-col items-start gap-5 border-t border-line-strong pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-3 text-sm text-muted"><Logo className="!text-[1.1rem] text-text" /><span>© {new Date().getFullYear()} {site.tagline}</span></p>
          <ul className="flex gap-5">
            {legal.map(([l, h]) => <li key={h}><Link href={h} className={linkCls}>{l}</Link></li>)}
          </ul>
        </div>
      </div>
    </footer>
  );
}
