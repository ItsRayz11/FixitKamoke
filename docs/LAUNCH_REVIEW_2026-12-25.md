# Fixit · Launch review

25 December 2026 · [Live store](https://www.fixitkamoke.xyz/) · Read-only audit

**Hold paid acquisition.** Start with a small set of verified products and one tested delivery area. Open sales once a staff member can take a test order from checkout to confirmation, dispatch, collection and reconciliation. Test cancellation separately.

## Five priorities

| Priority | Evidence | Change and acceptance test |
|---|---|---|
| 1 · Trust | The live shop listed 13 products. U38 had no photo and Over-Ear Wireless Headphones used a sample. Both had Add to cart. Contact asked for a message to get directions. | Verify every published price, photo, finish, stock count, compatibility and warranty. Hide unverified items from purchase, search and sitemap. Publish contact hours, a working number and pickup directions if applicable. Test a support request through to receipt. |
| 2 · Delivery | In the local demo, switching Kamoki to Lahore briefly left Free visible before Rs. 300. These are fixture rates. Checkout keeps the previous quote while waiting 300 ms plus network time. | In `src/app/(shop)/checkout/page.tsx` key shipping and advance results to current inputs like the coupon preview. Show “Checking delivery…” immediately. Disable submission until current totals arrive, show Retry on failure and reconfirm any changed price. Test slow connections, paste, autofill, Kamoke/Kamoki spelling and an unsupported city. |
| 3 · Sales measurement | `src/lib/orders/create-order.ts` records order_placed alongside pending_confirmation. `src/lib/admin/stats.ts` includes pending orders in Total sales and counts returned orders toward repeat customers. | Count distinct order IDs first reaching confirmed in order_status_history. Use Pakistan dates. Show placed, confirmed, delivered, cancelled after confirmation, returned and net cash separately. Verify a pending order contributes zero confirmed sales, a delivered order still counts once and refunds reconcile to the ledger. |
| 4 · Admin mistakes | `src/app/admin/(panel)/settings-actions.ts` line 69 skips a blank zone name on save. The deletion rule is in collapsed Help. | Reject blank names on existing zones. Make Disable the reversible default. Require an explicit Remove action naming the affected cities and resulting fee policy. Check accidental clearing leaves the original zone intact. |
| 5 · Operational proof | The project contains email and finance job endpoints. The checked-in Vercel config only specifies region. External schedules and delivery receipts were unverified. | Verify a transaction email, staff alert, failed-send retry and stale-order handling in staging. Test each enabled payment method, backup restoration, staff 2FA and least-privilege access. Check the live plan permits sales. [Vercel limits Hobby to personal use](https://vercel.com/pricing). Confirm hosting and database region match. |

## Shorter screens

**Mobile evidence** · At 375 px the local [Purchases form](launch-evidence-2026-12-25/fa-admin-finance-purchases375.png) measured 658 px, [Expenses](launch-evidence-2026-12-25/fa-admin-finance-expenses375.png) 594 px, Closing and Suppliers 562 px each, [Staff accounts](launch-evidence-2026-12-25/fa-admin-users375.png) 459 px. Phone preview stayed at 426 px even after a further five-second wait. Retest these widths in a production build. Keep the main grid shrinkable, stack amount and invoice fields, wrap long emails, and constrain wide tables to their own scroll region. Check every action at 320 and 375 px with long product and supplier names.

See the [live homepage](launch-evidence-2026-12-25/fl375.png), [live catalog](launch-evidence-2026-12-25/flshop375.png), [local analytics](launch-evidence-2026-12-25/fa-admin-analytics375.png) and [local payments](launch-evidence-2026-12-25/fa-admin-payments375.png) captures.

| Surface | Keep visible | Move or remove |
|---|---|---|
| Home | Persistent **Shop accessories** and **Repair quote**. Give model search a visible entry. | The six-slide banner occupies most of the 375 px first screen. Test one shorter static offer, drop the repeated introduction and keep the existing pause and reduced-motion support if rotation stays. |
| Shop | “Search by phone model” as a field. Show the model and finish once, with price, stock and purchase action. | Remove the three-line introduction. Check long U38 names at 375 px. Never let truncation hide the difference between two variants. |
| Product | “Fits your phone?” · compatible models · price · delivery estimate · warranty summary · Add to cart | Expand full specifications and policy details on demand. Keep genuine low-stock information. |
| Checkout | City, total, amount due now and on delivery, error beside its field. After submission show **Order received · Awaiting confirmation** and a tracking link until staff confirm. | Put notes and coupon entry behind text buttons. Keep return terms, fees and consent accessible before submission. |
| Repairs | “Tell us your model and fault. We’ll quote before starting.” Put the form next. | Collapse the four-step walkthrough into **How repairs work**. Keep price approval visible. |
| Dashboard | Nonzero pending orders, payment checks and ready-to-ship orders first. Each opens the filtered queue. | Five shortcuts precede urgent work on phones. Keep Add product and move occasional actions under More. Collapse zero counts into “All caught up.” |
| Store settings | Domain and status in one row. On error show “Check site address before sending links.” | Put technical instructions under **How to fix**. The localhost warning observed here was specific to the isolated preview. |
| Analytics | Confirmed orders · Last 30 days · Change from prior period | Move collection rules and experiment advice under **How we count**. Server-only orders lack device data. Show “Unavailable” for those device ratios even with 30+ starts, never a misleading 0%. |
| Finance and payments | Amount, status, due date, next action and irreversible consequences | Move examples, definitions, provider setup and logs behind labelled Help. Never hide a refund amount or credit balance. |

Use a single consistent question-mark button with an accessible name such as “How delivery fees work”. It must open by tap or keyboard, support dismissal and return focus when closed. Avoid hover-only help. Prefer a short inline disclosure for multi-line content. Keep status text alongside colour.

## Checkout and staff handoff

- **Order recovery** · A local cash order reached the order route on the server while the browser test timed out on “Your cart is empty.” In the checkout success branch, the cart clears before navigation. Keep a success state with the order reference and a working View order link even if navigation stalls. Test slow redirects, refresh and double taps. Require exactly one order, one stock deduction and one staff alert. This result needs staging verification.
- **Payments** · Local Bank transfer showed Setup required and Turn off simultaneously. The customer could select it and wait for instructions. Either label this “Manual · send details after order” or keep it off until configured. The COD-unavailable message recommends bank transfer unconditionally. Show only enabled alternatives. Verify each city has a usable method.
- **Money** · Finance counts delivery and counter sales, while Dashboard includes pending order value. Label these separately. Show “Setup · 1 of 6 complete” with the next task instead of all six descriptions. Keep opening-balance warnings visible. Begin a purchase with one line and Add item, rather than several empty item rows.
- **Privacy** · The order URL carries a guest access token. Local development logs showed the full URL. Verify production logs, analytics and support tools redact query strings and never record private links. Restrict event paths to approved route templates. The current event writer strips the query but accepts arbitrary slash-prefixed paths. No production disclosure was established.

## Local sales experiments

Kamoke shop [directory entries](https://pk.worldorgs.com/catalog/k%C4%81moke/cell-phone-store/kamoki-main-market) show local competition. [Pakistan assembly figures](https://www.brecorder.com/news/40445318/) suggest testing compatibility searches for locally assembled brands such as Infinix. Neither measures Kamoke purchases. [Google Trends](https://support.google.com/trends/answer/4365533) can show zero for low-volume terms. No verified local bestseller ranking was available.

| Test | Offer and destination | Evaluate |
|---|---|---|
| Charging | “Which charger fits your phone?” Show a verified charger and cable pair with real combined savings on the model page. | Confirmed orders and margin after delivery per pair. |
| Audio | “Earbuds for calls?” Offer a real microphone sample recorded in the shop and link to that exact finish. | Confirmed orders, returns and complaints. |
| Repair | “Charging problem? Get a quote first.” Link to the repair form. Offer a compatible accessory only after diagnosis. | Approved quotes and completed repairs, tracked separately from store orders. |

Start with Rs. 0 ad spend through owned channels. Test one offer at a time with a distinct code. Stop for stockouts, misleading compatibility, or nonpositive contribution after product cost, discount, packing, fees, delivery subsidy and expected returns. Set any paid acquisition cap below that contribution, leaving the desired profit. Do not advertise free delivery until the zone economics support it.

**WhatsApp** · Offer an optional channel link on the order tracking page after confirmation. Suggested copy “Want Kamoke deals? Follow our WhatsApp channel.” Keep support separate. Do not add buyers to a group automatically. Each offer should open the exact website product or bundle.

**Demand report** · Start with an on-demand Admin report. Compare the last 7 complete days with the previous 7. Rank products by first confirmations, delivered margin, unmet stock requests and returns. Group repair issues separately. Show raw counts, flag low data and exclude unpublished or sold-out items from ad suggestions. Keep phone numbers, addresses and raw search strings out of marketing analytics. Add only normalized model keys and campaign codes where needed. Require owner approval before publication. No scheduled traffic or spend was added.

## Verification and limits

| Area | What was checked | Still open |
|---|---|---|
| Public site | Chromium at 375, 768 and 1440 px on home, shop, repairs and contact. All four fit the viewport. Robots and sitemap returned 200 in the browser. A separate direct request received a Vercel checkpoint. | Check Search Console indexing and inspect real product structured data, product availability, business name, hours, canonical URL and local listing consistency. Check real iPhone Safari and Android Chrome. |
| Admin | Captured 33 local admin views at each width, including all nine finance screens, stock, orders, repairs, analytics, payments, settings, security, staff and editors for new products and posts. Used an isolated synthetic owner and in-memory database in a temporary Webpack preview with the project Tailwind loader. | No production admin login. Record-specific edits, role combinations, exports, every modal and every component state were not fully exercised. |
| Checkout | Search and out-of-stock browser checks passed. Local product, cart and checkout were exercised. Changing city reproduced a stale quote. A repeat COD run reached the order page, then the browser reported network I/O suspended at admin login. | Full browser suite incomplete. Recheck staff confirmation, dispatch, receipt and refunds in staging before opening sales. No real orders, emails or payments sent. |
| Engineering | 70 page files and 70 shared TSX components inventoried. Vitest 346 passed, then all five loopback-dependent driver tests passed separately. TypeScript and ESLint completed without reported errors. | Default Turbopack build check failed to start its CSS worker on Node 26 and 24 here. Reproduce on clean CI. Verify a normal build and browser-bundle secret check before launch. |
| Defensive checks | npm audit reported zero known advisories. Gitleaks flagged 16 matches across 48 commits, mainly test and sentinel locations. The source match was a comparison storage key. | No confirmed credential exposure in the reviewed matches. This does not certify production secrets, permissions, database backups or logs. |
| Hosting | Home, category and product routes declare 15-minute revalidation. Robots and sitemap declare one hour. Shop renders per request even without filters. | Cache the default catalog separately, retain dynamic filtering, measure crawler CPU and confirm cache invalidation on stock edits. No hosting changes or background jobs were made. |

Tools used included Playwright, Lighthouse, Vitest, Gitleaks and npm audit. Review criteria came from SaaS UX Patterns, UX Designer, UI Seven Rules and webapp-testing. Context7 and Chrome DevTools MCP were unavailable. The review used the installed Next.js 16.4.6 guide and direct browser checks.

### Mobile Lighthouse baseline

The canonical homepage scored **58 performance, 100 accessibility, 100 best practices and 100 SEO**. Largest Contentful Paint was 5.1 seconds and total blocking time was 270 ms. Lighthouse identified the audio banner image as the largest content element. Test a shorter, static first offer and defer the other imagery, then compare median results across three runs on the same device. The automated scores do not establish accessibility compliance or search rankings.

An earlier run through the bare domain during local builds scored 25 performance with 19.6 seconds LCP. The wide variation warrants a clean retest and real-user measurements. No website changes were made between runs, so this is not an improvement claim.
