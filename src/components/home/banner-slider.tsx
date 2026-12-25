"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/icon";

export interface Slide {
  id: string; label: string; title: string; text: string; href: string; cta: string;
  /** File name in /images/banners, made at 800 and 1400 px. */
  image: string;
  /** The photo's own background colour, so the photo melts into the banner. */
  ground: string;
  dark: boolean;
  /** A real reading from the catalogue, such as "from Rs. 749". */
  reading: string | null;
  /** The page is cached, so a slide carries its own end (epoch ms): from here its numbers may be out of date and are dropped. */
  exactUntil?: number | null;
  /** The title without a number, used once `exactUntil` has passed. */
  laterTitle?: string;
  /** From here the slide is no longer true at all and is left out. */
  overAt?: number | null;
}

const MOTION = "(prefers-reduced-motion: reduce)";
const watchMotion = (cb: () => void) => { const m = matchMedia(MOTION); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };

/**
 * The banner at the top of the home page: one solid colour per kind of product, and one for repairs. It moves on by itself
 * every 6.5 s; the filling bar under the current name is the timer itself, so pausing the bar pauses the banner. It holds while
 * pointed at, focused, off screen or in a hidden tab, stops once someone picks a slide, and never starts with reduced motion.
 * Swipe on touch. Later photos load only when their slide is next.
 */
export function BannerSlider({ slides: all }: { slides: Slide[] }) {
  const [clock, setClock] = useState(0); // 0 until the first end passes, so the first paint matches the cached page
  const slides = all.filter((s) => !s.overAt || s.overAt > clock)
    .map((s) => (s.exactUntil && s.exactUntil <= clock ? { ...s, title: s.laterTitle ?? s.title, reading: null } : s));
  const nextEnd = Math.min(...all.flatMap((s) => [s.exactUntil, s.overAt]).filter((t): t is number => !!t && t > clock));
  const n = slides.length;
  const [{ cur: at, prev, back }, setPos] = useState<{ cur: number; prev: number | null; back: boolean }>({ cur: 0, prev: null, back: false });
  const [playing, setPlaying] = useState(true);
  const cur = at < n ? at : 0; // the slide it stood on may just have been left out
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const held = hovered || focused;
  const [away, setAway] = useState(false);
  const still = useSyncExternalStore(watchMotion, () => matchMedia(MOTION).matches, () => true);
  const [warm, setWarm] = useState(false); // the next photo waits until the page itself has loaded
  const box = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let seen = true;
    const sync = () => setAway(!seen || document.hidden);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { threshold: 0.3 });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", sync); };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setWarm(true), 3000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const left = Math.max(0, nextEnd - Date.now());
    if (left > 2_147_000_000) return; // none, or beyond setTimeout's range; the page is rebuilt long before then
    const t = setTimeout(() => setClock(Math.max(nextEnd, Date.now())), left);
    return () => clearTimeout(t);
  }, [nextEnd]);

  const go = (to: number, isBack = false) => setPos((p) => (to === p.cur ? p : { cur: (to + n) % n, prev: p.cur, back: isBack }));
  const pick = (to: number, isBack = false) => { setPlaying(false); go(to, isBack); };
  const auto = n > 1 && playing && !still;

  if (n === 0) return null;
  return (
    <section
      ref={box} className="banner" aria-roledescription="carousel" aria-label="What we sell and repair"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)} onPointerLeave={() => setHovered(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setFocused(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}
    >
      <div
        className="banner-stage" aria-live={auto ? "off" : "polite"}
        onTouchStart={(e) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; }}
        onTouchEnd={(e) => {
          const s = touch.current, t = e.changedTouches[0];
          touch.current = null;
          if (!s || n < 2) return;
          const dx = t.clientX - s.x;
          if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(t.clientY - s.y) * 1.4) pick(cur + (dx < 0 ? 1 : -1), dx > 0);
        }}
      >
        {slides.map((s, i) => {
          const near = i === cur || i === prev || (warm && i === (cur + 1) % n);
          return (
            <div
              key={s.id} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}: ${s.label}`} aria-hidden={i !== cur} inert={i !== cur}
              className="banner-slide" data-state={i === cur ? (prev === null ? "first" : back ? "in-back" : "in") : i === prev ? "out" : "off"}
              data-dark={s.dark || undefined} style={{ ["--ground" as string]: s.ground }}
            >
              <div className="banner-photo" aria-hidden="true">
                {near && (
                  // eslint-disable-next-line @next/next/no-img-element -- sized in advance (800/1400 webp), so it uses none of the host's image quota
                  <img src={`/images/banners/${s.image}-1400.webp`} srcSet={`/images/banners/${s.image}-800.webp 800w, /images/banners/${s.image}-1400.webp 1400w`}
                    sizes="(min-width: 768px) 66vw, 100vw" alt="" decoding="async" fetchPriority={i === 0 ? "high" : "low"} />
                )}
              </div>
              <div className="container-x banner-copy">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.13em]"><span aria-hidden="true" className="h-0.5 w-6 bg-current" />{s.label}</div>
                <p className="banner-title">{s.title}</p>
                <p className="banner-text">{s.text}</p>
                <div className="banner-act">
                  <Link href={s.href} className={`btn !min-h-[48px] px-6 ${s.dark ? "btn-light" : "btn-primary"}`}>{s.cta}<Icon name="arrow" size={17} /></Link>
                  {s.reading && <span className="lcd text-sm">{s.reading}</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {n > 1 && (
        <div className="border-b border-line bg-surface">
          <div className="container-x flex items-stretch gap-2 md:gap-4">
            <ul className="flex min-w-0 flex-1 gap-1.5 md:gap-4">
              {slides.map((s, i) => (
                <li key={s.id} className="min-w-0 flex-1">
                  <button type="button" onClick={() => pick(i, i < cur)} aria-label={`Show ${s.label}`} aria-current={i === cur} className="banner-tab">
                    <span className="banner-bar" aria-hidden="true">
                      {i === cur && <span key={cur} className={auto ? "is-timed" : undefined} style={{ animationPlayState: held || away ? "paused" : "running" }} onAnimationEnd={() => go(cur + 1)} />}
                    </span>
                    <span className="truncate max-md:hidden">{s.label}</span>
                  </button>
                </li>
              ))}
            </ul>
            {!still && (
              <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause the banner" : "Play the banner"} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-2 hover:text-text">
                <Icon name={playing ? "pause" : "play"} size={18} />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
