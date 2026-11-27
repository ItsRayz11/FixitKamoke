"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Sheet } from "@/components/ui/sheet";
import { useCart } from "@/components/cart/cart-store";
import { Logo } from "@/components/layout/logo";

const links = [["Shop", "/shop"], ["Repairs", "/repairs"], ["Guides", "/blog"], ["Track order", "/track"], ["Contact", "/contact"]] as const;
const desktopLinks = [["Shop", "/shop"], ["Repairs", "/repairs"], ["Guides", "/blog"], ["Contact", "/contact"]] as const;

function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
}

/** Count badge that bumps whenever the number changes (the "cart indicator update" of the purchase response). */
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
    <span key={bump} className={`tabular inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-ink/90 px-1 text-xs font-medium text-white ${bump ? "bump" : ""}`} data-testid="cart-count">
      {shown}
    </span>
  );
}

export function SiteHeader({ whatsapp, account }: { whatsapp: string | null; account: { name: string } | null }) {
  const pathname = usePathname();
  // An overlay is open only for the page it was opened on, so navigating always closes it.
  const [open, setOpen] = useState<{ kind: "menu" | "search"; path: string } | null>(null);
  const menu = open?.kind === "menu" && open.path === pathname;
  const search = open?.kind === "search" && open.path === pathname;
  const toggle = (kind: "menu" | "search") => (o: boolean) => setOpen(o ? { kind, path: pathname } : null);
  const active = (h: string) => pathname === h || pathname.startsWith(`${h}/`);

  return (
    <header className="glass-nav sticky top-0 z-40 text-on-dark" style={{ paddingTop: "var(--safe-top)" }}>
      <div className="container-x flex h-14 items-center gap-2 sm:h-16 sm:gap-4">
        <button type="button" onClick={() => toggle("menu")(true)} aria-label="Open menu" className="-ml-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-sm)] transition-colors hover:bg-white/10 md:hidden">
          <Icon d="M4 7h16M4 12h16M4 17h10" />
        </button>
        <Link href="/" aria-label="Fixit home" className="rounded-md"><Logo /></Link>
        <nav aria-label="Main" className="ml-6 hidden items-center gap-1 text-[0.9375rem] md:flex">
          {desktopLinks.map(([l, h]) => (
            <Link key={h} href={h} aria-current={active(h) ? "page" : undefined}
              className={`inline-flex min-h-9 items-center rounded-lg px-3 transition-colors hover:bg-white/[0.07] hover:text-white ${active(h) ? "bg-white/[0.08] text-white" : "text-on-dark-2"}`}>
              {l}
            </Link>
          ))}
        </nav>
        <form action="/shop" role="search" className="relative ml-auto hidden max-w-sm flex-1 sm:block">
          <label htmlFor="site-search" className="sr-only">Search products</label>
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-on-dark-2"><Icon d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4-4" size={16} /></span>
          <input id="site-search" name="q" type="search" placeholder="Search by product or phone model"
            className="h-10 w-full rounded-[var(--radius-sm)] border border-white/10 bg-graphite pl-9 pr-3 text-sm text-on-dark transition-colors placeholder:text-on-dark-2 hover:border-white/20 focus:border-white/30" />
        </form>
        <div className="ml-auto flex items-center gap-1 sm:ml-0 sm:gap-2">
          <button type="button" onClick={() => toggle("search")(true)} aria-label="Search products" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-sm)] transition-colors hover:bg-white/10 sm:hidden">
            <Icon d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4-4" />
          </button>
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="hidden min-h-11 items-center rounded-lg px-3 text-sm text-on-dark-2 transition-colors hover:text-white lg:inline-flex">WhatsApp</a>
          )}
          <Link href={account ? "/account" : "/account/login"} className="hidden min-h-11 items-center rounded-lg px-3 text-sm text-on-dark-2 transition-colors hover:text-white sm:inline-flex">{account ? "Account" : "Sign in"}</Link>
          <Link href="/cart" className="btn btn-light !min-h-10 !gap-2 !px-3 sm:!px-3.5">
            <Icon d="M6 6h15l-1.5 9h-12zM6 6 5 3H2m6 17a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm10 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z" size={18} />
            <CartBadge />
            <span className="sr-only"> items in cart</span>
          </Link>
        </div>
      </div>

      <Sheet side="left" open={menu} onOpenChange={toggle("menu")} title="Menu" hideTitle>
        <Logo className="text-text" />
        <nav aria-label="Main mobile" className="mt-6">
          <ul className="divide-y divide-line border-y border-line">
            {links.map(([l, h]) => (
              <li key={h}><Link href={h} className="flex min-h-12 items-center justify-between text-base font-medium">{l}<span aria-hidden="true" className="text-muted"><Icon d="m9 6 6 6-6 6" size={16} /></span></Link></li>
            ))}
            <li><Link href={account ? "/account" : "/account/login"} className="flex min-h-12 items-center justify-between text-base font-medium">{account ? "My account" : "Sign in"}<span aria-hidden="true" className="text-muted"><Icon d="m9 6 6 6-6 6" size={16} /></span></Link></li>
          </ul>
        </nav>
        <div className="mt-6 grid gap-2">
          <Link href="/repairs" className="btn btn-primary">Book a repair</Link>
          {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-ti">Ask on WhatsApp</a>}
        </div>
      </Sheet>

      <Sheet side="top" open={search} onOpenChange={toggle("search")} title="Search products" hideTitle>
        <form action="/shop" role="search" className="flex gap-2">
          <label htmlFor="m-search" className="sr-only">Search products</label>
          <input id="m-search" name="q" type="search" autoFocus placeholder="Charger, case, phone model" className="h-12 min-w-0 flex-1 rounded-[var(--radius-sm)] border border-line bg-surface px-4 text-base" />
          <button className="btn btn-primary">Search</button>
        </form>
        <p className="mt-3 text-sm text-muted">Search by phone model, such as “iPhone 13”, to see accessories that fit it.</p>
      </Sheet>
    </header>
  );
}
