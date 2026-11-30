import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/logo";

/** Frame for the staff sign-in, two-step code and first-time setup pages: one card on the dark bench mat, set apart from the shop. */
export function StaffShell({ title, intro, children, footer }: { title: string; intro?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center bg-ink px-4 py-12 text-on-dark">
      <div className="w-full max-w-[26rem]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link href="/" className="text-white"><Logo /><span className="sr-only">: back to the shop</span></Link>
          <span className="text-sm text-on-dark-2">Staff</span>
        </div>
        <div className="auth-rise rounded-[var(--radius-xl)] bg-surface p-6 text-text shadow-[var(--shadow-pop)] sm:p-8">
          <h1 className="text-[1.75rem] font-semibold leading-tight">{title}</h1>
          {intro && <p className="mt-2 text-text-2">{intro}</p>}
          {children}
          {footer && <div className="mt-6 border-t border-line pt-5 text-[0.9375rem]">{footer}</div>}
        </div>
      </div>
    </main>
  );
}
