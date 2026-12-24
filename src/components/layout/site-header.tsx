"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Sheet } from "@/components/ui/sheet";
import { useCart } from "@/components/cart/cart-store";
import { Logo } from "@/components/layout/logo";
import { Icon, WhatsAppMark } from "@/components/ui/icon";
import { useSignedIn } from "@/lib/client/signed-in";

const links = [["Shop", "/shop"], ["Repairs", "/repairs"], ["Track an order", "/track"], ["Guides", "/blog"], ["Contact", "/contact"]] as const;
const barLinks = [["Shop", "/shop"], ["Repairs", "/repairs"], ["Track", "/track"], ["Guides", "/blog"]] as const;

/** Count that bumps whenever the number grows (the cart's answer to an add). */
function CartBadge() {
  const { count, ready } = useCart();
  const shown = ready ? count : 0;
  const prev = useRef(shown);
  const [bump, setBump] = useState(0);
  useEffect(() => {
    if (shown > prev.current) setBump((b) => b + 1);
    prev.current = shown;
  }, [shown]);
  return (
    <span key={bump} className={shown === 0 ? "sr-only" : `tabular inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-ink px-1 font-mono text-xs font-medium text-white ${bump ? "bump" : ""}`} data-testid="cart-count">
      {shown}
    </span>
  );
}

/**
 * The store's bar, from ref-227 #1 on light: a 76 px bar (64 on phones) with a hairline, the mark, four links grey turning
 * ink, and an outlined button that fills on hover (here: the cart). WhatsApp stays in the bar at every width (ref-241 #1:
 * the contact people come for is always visible). Below 1024 px a full-screen menu under the bar.
 */
export function SiteHeader({ whatsapp, hours, hasGuides = true }: { whatsapp: string | null; hours?: string | null; hasGuides?: boolean }) {
  const pathname = usePathname();
  const account = useSignedIn();
  // An overlay is open only for the page it was opened on, so navigating always closes it.
  const [open, setOpen] = useState<{ kind: "menu" | "search"; path: string } | null>(null);
  if (open && open.path !== pathname) setOpen(null); // forgotten on leaving, or going back would open it again
  const menu = open?.kind === "menu" && open.path === pathname;
  const search = open?.kind === "search" && open.path === pathname;
  const toggle = (kind: "menu" | "search") => (o: boolean) => setOpen(o ? { kind, path: pathname } : null);
  const { openSheet } = useCart();
  // The cart button is a real link to /cart; a plain click opens the cart over this page instead.
  const onCart = pathname === "/cart";
  const peek = (e: React.MouseEvent) => {
    if (onCart || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openSheet();
  };
  const active = (h: string) => pathname === h || pathname.startsWith(`${h}/`);
  const iconBtn = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-sm)] text-text transition-colors hover:bg-raised";

  // Checkout keeps only the way home and the way back to the cart: no menu, search or links to wander off through.
  if (pathname === "/checkout" || pathname.startsWith("/checkout/")) {
    return (
      <header className="site-bar sticky top-0 z-40" style={{ paddingTop: "var(--safe-top)" }}>
        <div className="container-x flex h-16 items-center justify-between gap-4 lg:h-[76px]">
          <Link href="/" className="inline-flex min-h-11 items-center"><Logo /><span className="sr-only"> home</span></Link>
          <Link href="/cart" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-text">
            <Icon name="arrow" size={16} className="rotate-180" />Back to cart
          </Link>
        </div>
      </header>
    );
  }

  return (
    <header className="site-bar sticky top-0 z-40" style={{ paddingTop: "var(--safe-top)" }}>
      <div className="container-x flex h-16 items-center gap-1 lg:h-[76px] lg:gap-0">
        <Dialog.Root open={menu} onOpenChange={toggle("menu")}>
          <Dialog.Trigger className={`${iconBtn} -ml-2.5 lg:hidden`} aria-label="Open menu"><Icon name="menu" size={22} /></Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Content className="menu-full fixed inset-0 z-50 flex flex-col overflow-y-auto overscroll-contain bg-canvas focus:outline-none" style={{ paddingTop: "var(--safe-top)" }}>
              <Dialog.Title className="sr-only">Menu</Dialog.Title>
              <Dialog.Description className="sr-only">Pages of the Fixit store</Dialog.Description>
              <div className="container-x flex h-16 flex-none items-center gap-1 border-b border-line">
                <Dialog.Close className={`${iconBtn} -ml-2.5`} aria-label="Close menu"><Icon name="close" size={22} /></Dialog.Close>
                <Logo className="ml-1" />
              </div>
              <div className="container-x flex flex-1 flex-col pb-[calc(2rem+var(--safe-bottom))] pt-6">
                <nav aria-label="Main mobile">
                  <ul className="flex flex-col gap-[18px]">
                    {links.filter(([, h]) => hasGuides || h !== "/blog").map(([l, h]) => (
                      <li key={h}><Link href={h} aria-current={active(h) ? "page" : undefined} className="inline-flex min-h-8 items-center text-[1.25rem] font-semibold leading-6 aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-[6px]">{l}</Link></li>
                    ))}
                    <li><Link href={account ? "/account" : "/account/login"} className="inline-flex min-h-8 items-center text-[1.25rem] font-semibold leading-6">{account ? "My account" : "Sign in"}</Link></li>
                  </ul>
                </nav>
                <div className="mt-9 flex flex-col gap-3">
                  <Link href="/repairs" className="btn btn-primary w-full !min-h-12">Get a repair quote</Link>
                  {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-semibold underline decoration-1 underline-offset-[3px]"><WhatsAppMark size={18} />Ask on WhatsApp</a>}
                  {hours && <p className="text-[0.8125rem] leading-5 text-muted">{hours}</p>}
                </div>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        <Link href="/" className="rounded-md px-0.5 lg:-ml-0.5"><Logo /><span className="sr-only"> home</span></Link>

        <nav aria-label="Main" className="ml-10 hidden items-center gap-[30px] lg:flex">
          {barLinks.filter(([, h]) => hasGuides || h !== "/blog").map(([l, h]) => (
            <Link key={h} href={h} aria-current={active(h) ? "page" : undefined}
              className={`relative inline-flex min-h-11 items-center text-[0.9375rem] font-semibold leading-[18px] transition-colors duration-500 ease-[cubic-bezier(.12,.23,.17,.99)] hover:text-text ${active(h) ? "text-text" : "text-muted"}`}>
              {l}
              {active(h) && <span aria-hidden="true" className="lamp absolute -bottom-px left-1/2 -translate-x-1/2 !h-[3px] !w-[10px] !shadow-none" />}
            </Link>
          ))}
        </nav>

        <form action="/shop" role="search" className="relative ml-auto mr-3 hidden w-full max-w-[18rem] md:block xl:max-w-[20rem]">
          <label htmlFor="site-search" className="sr-only">Search products</label>
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted"><Icon name="search" size={16} /></span>
          <input id="site-search" name="q" type="search" placeholder="Search a product or phone model"
            className="h-11 w-full rounded-[var(--radius-sm)] border border-line-strong bg-surface pl-9 pr-3 text-sm transition-colors placeholder:text-muted hover:border-[#b3b8af]" />
        </form>

        <div className="ml-auto flex items-center gap-0.5 md:ml-0 lg:gap-2">
          <button type="button" onClick={() => toggle("search")(true)} aria-label="Search products" className={`${iconBtn} md:hidden`}>
            <Icon name="search" size={20} />
          </button>
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Ask on WhatsApp" className={`${iconBtn} gap-2 xl:px-3`}>
              <WhatsAppMark size={20} /><span className="hidden text-sm font-semibold xl:inline">WhatsApp</span>
            </a>
          )}
          <Link href={account ? "/account" : "/account/login"} aria-label={account ? "Account" : "Sign in"} className={`${iconBtn} max-sm:hidden`}>
            <Icon name="user" size={20} />
          </Link>
          <Link id="header-cart" href="/cart" onClick={peek} aria-haspopup={onCart ? undefined : "dialog"} className="btn ml-1 !min-h-11 !gap-2 border-line-strong !px-3 transition-colors duration-500 hover:border-ink hover:bg-ink hover:text-white">
            <Icon name="cart" size={18} />
            <CartBadge />
            <span className="sr-only"> items in cart</span>
          </Link>
        </div>
      </div>

      <Sheet side="top" open={search} onOpenChange={toggle("search")} title="Search products" hideTitle initialFocusId="m-search">
        <form action="/shop" role="search" className="flex gap-2">
          <label htmlFor="m-search" className="sr-only">Search products</label>
          <input id="m-search" name="q" type="search" placeholder="Charger, case, phone model" className="h-12 min-w-0 flex-1 rounded-[var(--radius-sm)] border border-line-strong bg-surface px-4 text-base" />
          <button className="btn btn-primary">Search</button>
        </form>
        <p className="mt-3 text-sm text-muted">Search by phone model, such as “iPhone 13”, to see accessories that fit it.</p>
      </Sheet>
    </header>
  );
}
