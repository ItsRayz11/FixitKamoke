import { site } from "@/config/site";
import { whatsappLink } from "@/lib/whatsapp";
import { listPublishedPosts } from "@/lib/blog";
import { getStore } from "@/lib/settings";
import { CartSheet } from "@/components/cart/cart-sheet";
import { CartToast } from "@/components/cart/cart-toast";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { RevealScript } from "@/components/layout/reveal-script";

// Pages under this layout that set no refresh of their own (cart, checkout, FAQ, track…) still re-read the store's
// settings at least hourly; a page's own shorter value wins.
export const revalidate = 3600;

/**
 * Public storefront chrome. Nothing here reads the request (no cookies, no session), so the pages under it can be cached:
 * the header learns whether someone is signed in from a readable hint cookie, in the browser.
 */
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [store, posts] = await Promise.all([getStore(), listPublishedPosts(1).catch(() => null)]);
  const hasGuides = posts === null || posts.length > 0; // no menu link to an empty page; a database hiccup must not take the page down
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-text">
        Skip to content
      </a>
      {site.demoMode && (
        <div className="flex items-center justify-center gap-2.5 bg-amber-pale px-4 py-2 text-center text-sm text-[var(--tag-ink)]"><span aria-hidden="true" className="lamp !shadow-none" />
          Demo data: the products and prices below are test placeholders, not real stock
        </div>
      )}
      {store.announcement && (
        <div className="bg-ink px-4 py-2 text-center text-sm font-medium text-white">{store.announcement}</div>
      )}
      <SiteHeader whatsapp={whatsappLink({ kind: "general" }, store.whatsappNumber)} hours={store.openingHours} hasGuides={hasGuides} />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter hasGuides={hasGuides} />
      <CartToast />
      <CartSheet />
      <RevealScript />
    </>
  );
}
