"use client";

import { useEffect, useState } from "react";

/**
 * The paper customer card on the bench mat. On "Create account" it writes the name as it is typed into the form,
 * so the account visibly takes shape. Purely decorative: hidden from assistive technology, which reads the form itself.
 */
export function CustomerCard({ mode, nameInputId }: { mode: "signin" | "register"; nameInputId?: string }) {
  const [name, setName] = useState("");

  useEffect(() => {
    if (!nameInputId) return;
    const el = document.getElementById(nameInputId) as HTMLInputElement | null;
    if (!el) return;
    const read = () => setName(el.value.trim().slice(0, 40));
    read(); // a value restored after a server error
    el.addEventListener("input", read);
    return () => el.removeEventListener("input", read);
  }, [nameInputId]);

  const rows: [string, string][] = [
    ["Orders", "Every order and its status"],
    ["Addresses", "Filled in at checkout"],
    ["Wishlist", "Items you want to come back to"],
  ];

  return (
    <div aria-hidden="true" className="auth-card relative w-full max-w-[19rem] rounded-[var(--radius-lg)] bg-[var(--tag-paper)] p-2 text-[var(--tag-ink)]">
      <div className="rounded-[calc(var(--radius-lg)-6px)] border border-dashed border-[#2a241433] p-5">
        <p className="text-sm text-[#6b5f43]">Fixit customer</p>
        <p className={`mt-1 min-h-8 truncate font-display text-2xl font-semibold leading-8 ${name || mode === "signin" ? "" : "text-[#6b5f43]"}`}>
          {mode === "signin" ? "Welcome back" : name || "Your name"}
        </p>
        <dl className="mt-5 space-y-3 border-t border-dashed border-[#2a241433] pt-4 text-sm">
          {rows.map(([t, d]) => (
            <div key={t}>
              <dt className="font-medium">{t}</dt>
              <dd className="text-[#4d4430]">{d}</dd>
            </div>
          ))}
        </dl>
      </div>
      <span className="auth-stamp absolute -bottom-3 right-5 rotate-[-6deg] rounded-md border-2 border-accent bg-[var(--tag-paper)] px-2.5 py-0.5 text-sm font-semibold text-accent">
        Optional
      </span>
    </div>
  );
}
