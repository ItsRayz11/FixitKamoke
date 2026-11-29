import Link from "next/link";
import type { ReactNode } from "react";
import { CustomerCard } from "@/components/account/customer-card";

type Mode = "signin" | "register" | "forgot" | "reset";

/**
 * Frame for the customer sign-in pages: the dark bench mat with the paper customer card on the left (wide screens only),
 * the form on the right. Sign in and Create account share a switch at the top so people can change their mind in one tap.
 */
export function AuthShell({ mode, title, intro, children, footer }: { mode: Mode; title: string; intro?: string; children: ReactNode; footer?: ReactNode }) {
  const pair = mode === "signin" || mode === "register";
  return (
    <div className="mx-auto grid max-w-[60rem] overflow-hidden rounded-[var(--radius-xl)] border border-line bg-surface lg:grid-cols-[0.85fr_1fr]">
      <aside className="relative hidden flex-col justify-between gap-10 bg-ink p-10 text-on-dark lg:flex">
        <div>
          <p className="font-display text-2xl font-semibold leading-tight text-white">
            {pair ? "Your account at the Fixit counter" : "Back into your account"}
          </p>
          <p className="mt-3 max-w-[22rem] text-on-dark-2">
            {pair
              ? "Guests can always order without one. An account keeps your orders and details in one place."
              : "Reset links work for one hour and only once. Your orders stay on your account."}
          </p>
        </div>
        {pair && <CustomerCard mode={mode} nameInputId={mode === "register" ? "name" : undefined} />}
      </aside>

      <div className="p-5 sm:p-8 lg:p-10">
        {pair && (
          <nav aria-label="Account" className="mb-7 grid grid-cols-2 rounded-[var(--radius-sm)] bg-raised p-1 text-[0.9375rem] font-medium">
            {([["signin", "/account/login", "Sign in"], ["register", "/account/register", "Create account"]] as const).map(([m, href, label]) => (
              <Link
                key={m}
                href={href}
                aria-current={m === mode ? "page" : undefined}
                className={`flex min-h-11 items-center justify-center rounded-[calc(var(--radius-sm)-3px)] transition-[background-color,color,box-shadow] duration-[var(--dur-base)] ${m === mode ? "bg-surface text-text shadow-[var(--shadow-card)]" : "text-text-2 hover:text-text"}`}
              >
                {label}
              </Link>
            ))}
          </nav>
        )}
        <h1 className="text-[1.75rem] font-semibold leading-tight">{title}</h1>
        {intro && <p className="mt-2 text-text-2">{intro}</p>}
        <div className="mt-6">{children}</div>
        {footer && <div className="mt-6 space-y-2 border-t border-line pt-5 text-[0.9375rem]">{footer}</div>}
      </div>
    </div>
  );
}
