"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Marks the page as able to animate (html.rv-on), then lets each `.reveal` block rise once as it enters the screen.
 * Without this script, or with reduced motion, every block is simply there. Runs again after each client navigation.
 */
export function RevealScript() {
  const pathname = usePathname();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    // What is already on screen stays put (no blink after hydration); only what is below the fold will rise.
    const els = [...document.querySelectorAll<HTMLElement>(".reveal:not(.is-in)")];
    for (const el of els) if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-in");
    document.documentElement.classList.add("rv-on");
    // A readout on screen at load plays its settle once: digits drop to 0 without a transition, then roll to the value.
    const rolls = [...document.querySelectorAll<HTMLElement>("[data-roll]")].filter((el) => el.getBoundingClientRect().top < window.innerHeight);
    rolls.forEach((el) => el.classList.add("roll-from"));
    void document.body.offsetWidth;
    const raf = requestAnimationFrame(() => rolls.forEach((el) => el.classList.remove("roll-from")));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    els.filter((el) => !el.classList.contains("is-in")).forEach((el) => io.observe(el));
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [pathname]);
  return null;
}
