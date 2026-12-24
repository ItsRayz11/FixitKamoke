# Fixit design system: "the readout"

Fixit shows every accessory the way the counter's USB power meter shows it: the numbers that matter (watts, connector,
mAh, length, which phones) in a small grey-green readout beside the exact price. A repair is a reading too: a status
light that is amber while it waits for the customer and green once approved.

Tokens and shared classes live in `src/app/globals.css`. The why behind each choice is in `.stir/why.md`.

## Colour

Three colours carry meaning and nothing else. Everything else is neutral "matte charger plastic".

| Token | Value | Use |
|---|---|---|
| `--color-canvas` | `#f4f5f2` | page ground |
| `--color-surface` | `#ffffff` | cards, fields |
| `--color-raised` | `#eceee9` | tinted panels, footer, category tiles |
| `--color-line` / `--color-line-strong` | `#dfe2dc` / `#c7cbc3` | hairlines / outlines of chips and secondary buttons |
| `--color-field` | `#848a83` | edge of text fields and selects (3:1, WCAG 1.4.11) |
| `--color-text` / `-2` / `muted` | `#121412` / `#464b46` / `#5c625c` | text (muted is 5.7:1 on the ground) |
| `--color-ink` | `#121412` | primary buttons, the one dark band, admin sidebar |
| `--amber` | `#f2a516` | the lit light: mark, "waiting for you", sale timer. Fill only, never text |
| `--color-accent` | `#8a5300` | amber as text (5.8:1): sale %, the few accent words |
| `--green` / `--color-ok` | `#22a05a` / `#157a3f` | confirmed / in stock: lamp fill / text |
| `--lcd` / `--lcd-ink` / `--lcd-dim` / `--lcd-bezel` | `#dfe5d3` / `#1d2a1c` / `#4c5946` / `#c3cbb5` | inside a readout only |

No gradients (except the photo shade), no glows, no coloured shadows.

## Type

- **Mona Sans** (OFL, self-hosted, `src/app/fonts/`) for titles and text. Titles 640 to 720, tracking −0.015 to −0.03 em, leading 0.9 to 1 on the big ones.
- **Geist Mono** (OFL) for every measured value: prices, specs, references, counts, order and repair numbers.
- `.page-title` for reading and tool pages; `.section-title` for section heads.

## Signature pieces

- **Readout** (`.readout`, `<Readout>` / `readingsFor()` in `src/components/ui/readout.tsx`): LCD cells split by the bezel
  line, label above, value below. Values come only from the product's real `specs` and `compatible_devices`.
- **Roll** (`<Roll value>`): digits roll into their value once (hero, product page) and when they change (cart quantity).
  Gated by `html.rv-on`, set by `<RevealScript>`; off with reduced motion.
- **Lamp** (`.lamp`, `data-state` = none/amber, `ok`, `off`, `bad`): a USB-C-port stadium (about 3.2:1). Stock, repair and
  order status, the fact row, the footer sign.
- **Mark** (`<Logo>`, `.mark`): the wordmark whose last "i" has a lit square tittle; `state="ok"` turns it green.
- **LCD chip** (`.lcd`): a single reading inline, such as an order or repair reference.

## Components

- Cart sheet (`<CartSheet>`): the header cart button opens it over the page (bottom on phones, right-hand panel from 768 px);
  `/cart` stays the full page and the link still works without JS. Rows come from `<CartLines>` in both. It asks the server only while open.
- Stepper (`.stepper`): the card and quick-view add button once the product is in the cart (− count +), same size, no jump.
- Added message (`<CartToast>`): product picture, "View cart" and "Checkout"; 6 s, held while pointed at or focused.
- Order tick (`.order-tick`): draws once when an order got through; never on unpaid online, cancelled or returned orders.
- Buttons: `.btn` + `.btn-primary` (matte ink, press sinks 1 px), `.btn-ti` (white, outline), `.btn-light` / `.btn-glass` on dark.
- `.chip`: filter and category stadium; `aria-current` or `aria-pressed` fills it ink.
- Product card (`.card`, `.card-bar`): hairline frame, add bar rising over the photo on hover/focus; under the price on touch and under 640 px.
- Icons: Carbon only, through `<Icon name>` in `src/components/ui/icon.tsx`. WhatsApp's own mark via `<WhatsAppMark>` only where the link opens WhatsApp.
- Corners: controls 10 px, cards and photo stages square (hairline framed), dialogs keep 18 px.

## Photos and banners (2026-12-24)

- **Banner slider** (`BannerSlider`, home): one solid-colour photo per kind of product, repairs second, offers last. The words, colour
  and photo of a kind live in `src/lib/domain/kind-visuals.ts`; a kind with no entry gets no banner and an icon tile. Prices on banners are
  the real lowest price in stock. Files: `public/images/banners/<name>-800.webp` and `-1400.webp`.
- **Doors**: the two halves of the shop, Accessories and Repairs, under the banner.
- **Sample photos** (`src/lib/domain/sample-photos.ts`): stock photos that stand in for the old drawings, always labelled "Sample photo",
  never sent to search engines. A photo uploaded in Admin > Products replaces one at once.
- **Repair journey** (`RepairJourney`): five steps on a line whose lights come on in turn. Faults to pick: `src/lib/domain/repair-faults.ts`.
- All stock photos are from Pixabay (Pixabay Content License) and are sized in advance, so they use no image-optimisation quota.

## Motion

Curve `cubic-bezier(.22,1,.36,1)`. Blocks marked `.reveal` rise 16 px over 0.6 s once (only below the fold, only with JS).
Nothing loops, except the home banner: it moves on every 6.5 s, holds on hover, focus or off screen, has a pause button and stays still with reduced motion. `prefers-reduced-motion` shows everything at rest.

## Legacy names

`glass-*`, `ti-*`, `holo-*`, `btn-glass`, `--tag-paper` are kept and remapped so older markup keeps working; new code
should not use them (`btn-ti` is still the outlined button). The amber `text-accent` is a warning colour only, never a
link colour: links are ink and underlined.

## Status lights

One helper per kind of status, so the same status always gets the same light:
- `orderLamp(status)` in `src/lib/orders/lookup.ts`;
- `repairLamp(status, viewer)` in `src/lib/domain/repair-state.ts`;
- `<StatusLamp state>` in `src/components/ui/status-lamp.tsx` draws the light and its words.

Amber means someone must act. For a new repair request that is the customer on the storefront (off) but staff in the
admin (amber).

## Admin

The same system, quieter:
- light sidebar on the surface colour with a hairline; group names in small mono capitals;
- the current page in ink on the raised colour, with a 2 px ink edge;
- counts of things waiting in amber;
- phones get a top bar like the store's and a white bottom tab bar;
- cards square and hairline-framed;
- table headings in small mono capitals, money and counts in mono, right-aligned;
- statuses as lights (`Pill` and `StatusLamp`);
- the dashboard's 30-day figures on the LCD readout panel, the to-do tiles each with a light (amber when there is something to do, off at zero).

The staff sign-in pages keep the dark bench.
