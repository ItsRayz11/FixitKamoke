# Reusable website launch audit

Copy the instructions below. Fill in what you know and let the reviewer infer the rest from the project.

---

Audit [project and URL] for [audience, location and language]. The main outcome is [business event, e.g. an order confirmed by staff]. Secondary outcomes are [e.g. delivered orders and approved repair quotes]. Budget and hosting limits are [limits]. Start with a read-only review. Ask only questions that change a decision.

1. Map the actual routes, shared components, roles, data stores, integrations and scheduled work. Compare the deployed version with the workspace. Record exactly what you observed, what you inferred and what remains untested. Treat previous reports as leads.
2. Walk through discovery, search, detail, checkout, confirmation, fulfilment, support, cancellation, return and repeat purchase. Test guest, returning customer and staff flows with isolated synthetic data. Check long names, no results, low stock, bad input, slow connections, back navigation, duplicate taps, failed payments and recovery. Never submit live orders or send real messages.
3. Capture relevant screens at 375, 768 and 1440 pixels. Check keyboard use, focus, zoom, contrast, labels, target sizes, sticky controls, reduced motion and layout shifts. Show one clear next action per decision. Keep price, fees, timing, risks, consent and errors visible. Move optional explanations into labelled, keyboard-accessible Help disclosures. Provide exact shorter copy for the worst screens.
4. Review the admin as a working operator. Time how long it takes to find urgent work, check money, correct a mistake and fulfil an order. Check empty states, permissions, audit history, exports, destructive confirmations and recovery. Reconcile dashboard totals against source records.
5. Review server-side business rules, stock concurrency, payment verification, duplicate events, notification retries, data minimization, backups and restore evidence. Run existing defensive tests, redacted secret checks and dependency audits. Keep credentials and customer details out of reports. Separate verified issues from configuration that needs checking.
6. Check indexability, canonical URLs, robots, sitemaps, structured data, local contact details and private pages. Run mobile Lighthouse on representative public pages and distinguish lab runs from field data. Check caching, bots, database calls and shared hosting costs. Before proposing scheduled work, calculate monthly usage against current official limits and provide an on-demand option.
7. Research current local demand using dated, linked sources. Distinguish listings from sales. Suggest three small offer tests with audience, message, landing page, cost cap and stop rule. Use honest claims, opt-in communication and an easy exit. Count the chosen business event once per record and track downstream losses.
8. Return a launch verdict, five priorities and a linked evidence appendix. For each priority give the screen or file, observed impact, smallest fix and how to verify it. Include a coverage matrix and failed or blocked checks. Keep the summary under 200 words.

Do not change production, publish, spend, schedule, commit or push without explicit authorization. If implementation is requested, fix the highest-impact issues first, repeat the same checks and report measured changes.
