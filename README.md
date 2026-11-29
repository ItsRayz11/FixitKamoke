# Fixit

Online shop and back office for Fixit, a phone repair and accessories shop in Kamoki, Pakistan. Live at https://fixitkamoke.xyz.

Customers buy accessories, book repairs and track orders. Staff manage orders, repairs, stock, payments (cash on delivery, bank, JazzCash, Easypaisa), money records and credit, email, the blog and staff accounts.

**Start here:** [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) (what exists and where things stand), then [docs/LAUNCH_BLOCKERS.md](docs/LAUNCH_BLOCKERS.md) (what only the owner can provide). Read [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) before styling anything.

## Stack

Next.js 16 (App Router; `proxy.ts` replaces `middleware.ts`), React 19, Tailwind CSS 4, TypeScript, Zod. Postgres on Neon in production; an embedded PGlite database for local work and tests. Hosted on Vercel. Pushing to `master` deploys production.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:3000, embedded database, no setup needed
```

Copy `.env.example` to `.env.local` only if you need a real service. Never point local work or tests at the live database.

## Checks

```bash
npm run typecheck
npm run lint
npm test                                  # unit and integration tests (Vitest)
npx playwright test                       # browser tests; forces an empty DATABASE_URL
npm run build && npm run test:prod        # production build against a real Postgres connection
npm run check:secrets
```

## Database

Migrations live in `db/migrations/` and run once each, in order: `DATABASE_URL=... npm run db:migrate`. Back up first. Every new table needs `enable row level security` (a test enforces it).

`scripts/remove-demo-data.mjs` removes the DEMO products, coupon and delivery zones that a test run once wrote into the live database. It backs up first, does a dry run unless given `--confirm`, and refuses to touch anything a real order, purchase or repair uses.

## Docs

| File | What it covers |
|---|---|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the code is laid out |
| [DECISION_LOG.md](docs/DECISION_LOG.md) | Why things are the way they are |
| [DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md), [GO_LIVE_GUIDE.md](docs/GO_LIVE_GUIDE.md) | Hosting, environment variables, payments, real-phone checks |
| [FINANCE_RELEASE.md](docs/FINANCE_RELEASE.md) | Money records, credit (udhaar) and their release steps |
| [PRODUCT_PHOTOGRAPHY_GUIDE.md](docs/PRODUCT_PHOTOGRAPHY_GUIDE.md) | How to shoot product photos |
| [QA_CHECKLIST.md](docs/QA_CHECKLIST.md) | Manual checks |
| [FINAL_AUDIT.md](FINAL_AUDIT.md) | November audit, including the live-data incident |

The other files in `docs/` are earlier briefs and plans, kept for history.
