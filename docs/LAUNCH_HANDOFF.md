# Fixit release checks

This branch keeps automatic deployments off for `launch-readiness-20261225`. Merging into master can deploy. No schema change, scheduled job, external marketing request or paid dependency was added.

## Before enabling sales

1. **Products** · Upload real HTTPS photos before launch. Production without demo mode filters out archived products and those without a hosted photo. The URL check cannot verify authenticity. Review the first visible product, price, variant, warranty and compatibility. Published items without hosted photos appear as inquiry-only previews on /shop. They cannot be purchased. Preview listings omit stock, prices and discounts. Stock, sale and price filters only show purchasable items. To exercise previews in development, start the isolated demo server with FIXIT_TEST_PREVIEWS=1.
2. **Contact and shipping** · Enter the real address, hours, phone, delivery cities, rates and approved terms. Kamoke and Kamoki match the same zone. Use the active switch to pause a zone. Check the fallback rule before removing one.
3. **Payments** · Choose only methods the shop can fulfil. Manual bank transfers require sending details after every order when no account is configured. Check live merchant callbacks separately in provider test mode. Do not mark payment received without evidence.
4. **Operations** · Confirm notification receipts and retry handling, staff two-step sign-in, role restrictions, backup restoration, private URL redaction, hosting eligibility, region and usage limits. Check existing external scheduling before adding anything.
5. **Tracking** · Optionally set `WHATSAPP_CHANNEL_URL` to an approved public WhatsApp channel URL. No invitations are sent automatically. The customer link appears for confirmed or later eligible orders.
6. **Analytics** · First confirmations and delivered order value use Pakistan calendar days. Delivered value is gross. Reconcile refunds and collections in Finance. The demand list compares two complete seven-day windows, counts an order once per product and highlights losses and outstanding stock requests. Repair groups are keyword estimates. Confirm margin and stock before using any suggestion.
7. **Release** · Verify phones with real keyboards, checkout with changing rates, order status, cash handoff, refund, stock, notifications and a known search result. Compare mobile Lighthouse on a production build with the previous baseline. Check live usage after one day and seven days.

For local Windows checks, `npm run check:secrets -- --webpack` uses the fallback compiler. Set `E2E_WEBPACK=1` for the regular Playwright command when the default CSS worker cannot start. The Playwright server uses only an in-memory database. Never submit test orders to production.
