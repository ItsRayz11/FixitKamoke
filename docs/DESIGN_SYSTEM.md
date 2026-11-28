# Fixit design system: "the repair bench"

Adopted 2026-11-27. Replaces the V2 "Liquid Glass + Titanium" look. Tokens live in `src/app/globals.css`.

## Direction
- **Product:** a counter in Kamoki that sells phone accessories at exact PKR prices and repairs phones only after the customer approves the quote.
- **Character:** straight-talking, bench-precise, local.
- **World:** the repair bench: a dark green anti-static mat, the lit bench top, paper job tickets and hanging price tags.
- **Moments:** the hero product on the bench with its price tag; the repair steps as a paper job ticket with an "Approved by you" stamp.
- **Signature:** the punched price tag (`.tag`, or `<Price tag />`). Use it only where the price is the point: the hero product and the product page.

## Colour
| Role | Value |
| --- | --- |
| Dark chrome (header, hero, footer) `--color-ink` | `#0d1513` |
| Raised dark `--color-graphite` | `#142019` |
| Text on dark / secondary on dark | `#edf2ef` / `#a9b6b1` |
| Page `--color-canvas` / card `--color-surface` / raised `--color-raised` | `#f3f4f0` / `#ffffff` / `#e9ebe5` |
| Text / secondary / muted | `#141a18` / `#46504c` / `#5b6662` |
| Accent (mat green) | `#1d6b52`, hover `#155440`, on dark `#8fd6b4` |
| Tag paper / tag ink | `#f4ead2` / `#2a2414` |

One accent, used for the primary action, selection and links. On dark surfaces the primary button is off-white (`.btn-light`) and the secondary is a hairline outline (`.btn-glass`). No hue-to-hue gradients, glows, coloured shadows or backdrop blur.

## Type
- Interface: IBM Plex Sans (400/500/600, plus 700 for `font-bold` and `<strong>`). No 800/900 weights.
- Headlines (`h1`–`h3`, `.font-display`): Bricolage Grotesque at 600 with optical sizing.
- Sentence case everywhere; no uppercase tracked labels. Prices and counts use `.tabular`.

## Shape and depth
Controls 10px radius, cards 14px, panels and sheets 18px. Borders are hairlines (`--color-line`). Shadows are neutral and small; cards only gain a shadow on hover.

## Motion
One curve, `cubic-bezier(0.22, 1, 0.36, 1)`. Feedback 140ms, entrances 300–600ms. The homepage motion is pure CSS in `globals.css`: `.tag-swing` (the hero price tag settles once on its hole), plus `.reveal` and `.stamp-in` (scroll-driven, only where `animation-timeline` is supported). All of it sits inside `prefers-reduced-motion: no-preference`, and none of it lowers text opacity. GSAP was tried and dropped: its chunk cost about 430 ms of main-thread time on a throttled phone, for three simple motions.

## Legacy class names
`glass-*`, `ti-*`, `holo-*`, `btn-ti` and `btn-glass` are kept so every page and the admin area share the new look; they now render as quiet surfaces. Prefer them (or the tokens) over new one-off colours.
