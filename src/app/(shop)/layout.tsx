import { site } from "@/config/site";
import { whatsappLink } from "@/lib/whatsapp";
import { getStore } from "@/lib/settings";
import { getCustomer } from "@/lib/auth/session";
import { CartToast } from "@/components/cart/cart-toast";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

export const dynamic = "force-dynamic";

/** Public storefront chrome. The admin area and account pages use their own layouts. */
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [store, customer] = await Promise.all([getStore(), getCustomer()]);
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-text">
        Skip to content
      </a>
      {site.demoMode && (
        <div className="bg-[var(--tag-paper)] px-4 py-2 text-center text-sm text-[var(--tag-ink)]">
          Demo data: the products and prices below are test placeholders, not real stock
        </div>
      )}
      {store.announcement && (
        <div className="bg-accent px-4 py-2 text-center text-sm font-medium text-white">{store.announcement}</div>
      )}
      <SiteHeader whatsapp={whatsappLink({ kind: "general" }, store.whatsappNumber)} account={customer ? { name: customer.name } : null} />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter />
      <CartToast />
    </>
  );
}
