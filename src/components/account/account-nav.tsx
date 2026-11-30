import Link from "next/link";
import { logoutAction } from "@/app/(shop)/account/actions";

const links = [["Orders", "/account"], ["Addresses", "/account/addresses"], ["Wishlist", "/account/wishlist"], ["Security", "/account/security"]] as const;

/** Header for the signed-in customer pages: who is signed in, the four account sections as a switch, and Sign out. */
export function AccountNav({ name, current }: { name: string; current: string }) {
  return (
    <header className="mb-8">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-muted">Signed in as</p>
          <p className="truncate font-display text-2xl font-semibold leading-tight">{name}</p>
        </div>
        <form action={logoutAction}><button className="btn btn-ti flex-none whitespace-nowrap">Sign out</button></form>
      </div>
      <nav aria-label="Account" className="mt-5 grid grid-cols-4 gap-1 rounded-[var(--radius-sm)] bg-raised p-1 text-[0.9375rem] font-medium">
        {links.map(([l, h]) => (
          <Link
            key={h}
            href={h}
            aria-current={current === h ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center rounded-[calc(var(--radius-sm)-3px)] px-1 transition-[background-color,color,box-shadow] duration-[var(--dur-base)] ${current === h ? "bg-surface text-text shadow-[var(--shadow-card)]" : "text-text-2 hover:text-text"}`}
          >
            {l}
          </Link>
        ))}
      </nav>
    </header>
  );
}
