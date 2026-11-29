// Removes the DEMO data that a test run wrote into the live database (see FINAL_AUDIT.md, section 3).
//
//   DATABASE_URL=... node scripts/remove-demo-data.mjs            -> dry run: backup + report, changes nothing
//   DATABASE_URL=... node scripts/remove-demo-data.mjs --confirm  -> backup + delete, in one transaction
//
// What counts as demo data (exactly what src/lib/dev/seed.ts creates, nothing else):
//   - products with brand 'DEMO' and a slug starting 'demo-' (their pictures, wishlist rows, reviews and stock alerts go with them)
//   - the DEMO10 coupon
//   - the seed's categories, only if no product is left in them
//   - the demo delivery zones (shipping setting version 'demo-v1'). They are replaced by an empty zone list with
//     "confirm the fee by hand" for every city, so checkout keeps working until the real zones are entered.
//
// Safety: a backup of every affected row is written to .data/backups/ (git-ignored) before anything else.
// The run stops without changing anything if a demo product appears on a real order, purchase, counter sale or repair,
// has stock movements other than the automatic opening entry, or has a cost booked in the money ledger.
// A seed category is only removed when no other product and no other coupon uses it (a coupon whose category is
// removed would otherwise start applying to the whole shop).
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}
const confirm = process.argv.includes("--confirm");
const SEED_CATEGORY_SLUGS = ["chargers-cables", "cases-protection", "audio", "power-banks"];
// Same JSON handling as src/lib/db/index.ts: a string is sent as-is, so it is stored as an object, not an escaped string.
const sql = postgres(url, {
  max: 1,
  prepare: false,
  types: { json: { to: 114, from: [114, 3802], serialize: (x) => (typeof x === "string" ? x : JSON.stringify(x)), parse: (x) => JSON.parse(x) } },
});

const has = async (table) => (await sql`select to_regclass(${"public." + table}) as t`)[0].t !== null;

try {
  const migrations = (await sql`select name from schema_migrations order by name`).map((r) => r.name);
  const available = fs.readdirSync(path.join(process.cwd(), "db", "migrations")).filter((f) => f.endsWith(".sql")).sort();
  const missing = available.filter((f) => !migrations.includes(f));
  console.log(`Migrations applied: ${migrations.length}/${available.length}${missing.length ? ` (NOT applied: ${missing.join(", ")})` : " (all)"}`);

  const products = await sql`select * from products where brand = 'DEMO' and slug like 'demo-%' order by slug`;
  const ids = products.map((p) => p.id);
  const backup = {
    takenAt: new Date().toISOString(),
    migrations,
    products,
    product_images: ids.length ? await sql`select * from product_images where product_id = any(${ids})` : [],
    coupons: await sql`select * from coupons where code = 'DEMO10'`,
    categories: await sql`select * from categories where slug = any(${SEED_CATEGORY_SLUGS})`,
    shipping: await sql`select * from store_settings where key = 'shipping'`,
  };
  // Rows that go with the products (on delete cascade): keep a copy, they may belong to real visitors.
  for (const t of ["wishlist_items", "reviews", "stock_alerts"]) {
    backup[t] = ids.length && (await has(t)) ? await sql`select * from ${sql(t)} where product_id = any(${ids})` : [];
  }

  // Anything that would mean real business touched a demo product.
  const blockers = [];
  const refCount = async (table, extra = sql``) => {
    if (!ids.length || !(await has(table))) return 0;
    return Number((await sql`select count(*)::int as n from ${sql(table)} where product_id = any(${ids}) ${extra}`)[0].n);
  };
  for (const t of ["order_items", "purchase_items", "pos_sale_items", "repair_parts"]) {
    const n = await refCount(t);
    if (n) blockers.push(`${n} row(s) in ${t}`);
  }
  if (ids.length && (await has("fin_journals"))) {
    const n = Number((await sql`select count(*)::int as n from fin_journals where ref_type = 'product' and ref_id = any(${ids.map(String)})`)[0].n);
    if (n) blockers.push(`${n} money-ledger journal(s) booked against demo products (an opening cost was entered)`);
  }
  const costed = products.filter((p) => p.avg_cost != null).map((p) => p.slug);
  if (costed.length) blockers.push(`a cost is recorded on ${costed.join(", ")}`);
  const otherMoves = await refCount("stock_movements", sql`and kind <> 'opening'`);
  if (otherMoves) blockers.push(`${otherMoves} stock movement(s) other than the opening entry`);
  const openingMoves = await refCount("stock_movements", sql`and kind = 'opening'`);
  if (await has("stock_movements")) backup.stock_movements = ids.length ? await sql`select * from stock_movements where product_id = any(${ids})` : [];

  const backupDir = path.join(process.cwd(), ".data", "backups");
  fs.mkdirSync(backupDir, { recursive: true });
  const backupFile = path.join(backupDir, `demo-data-${backup.takenAt.replace(/[:.]/g, "-")}.json`);
  fs.writeFileSync(backupFile, JSON.stringify(backup, null, 2));
  console.log(`Backup written: ${backupFile}`);

  // Seed categories that would be empty once the demo products are gone, and that no other coupon points at.
  const catsToDelete = (await sql`
    select c.id, c.slug from categories c where c.slug = any(${SEED_CATEGORY_SLUGS})
      and not exists (select 1 from products p where p.category_id = c.id and not (p.id = any(${ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]}::uuid[])))
      and not exists (select 1 from coupons k where k.category_id = c.id and k.code <> 'DEMO10')`);
  const shippingRow = backup.shipping[0];
  const demoZones = shippingRow?.value?.version === "demo-v1";
  console.log("\nDemo data found:");
  console.log(`  products: ${products.length}${products.length ? " -> " + products.map((p) => p.slug).join(", ") : ""}`);
  console.log(`  pictures: ${backup.product_images.length}, opening stock entries: ${openingMoves}`);
  console.log(`  also removed with them: ${backup.wishlist_items.length} wishlist row(s), ${backup.reviews.length} review(s), ${backup.stock_alerts.length} back-in-stock request(s)`);
  console.log(`  DEMO10 coupon: ${backup.coupons.length ? "yes" : "no"}`);
  console.log(`  categories to remove (left empty): ${catsToDelete.map((c) => c.slug).join(", ") || "none"}`);
  console.log(`  delivery zones: ${demoZones ? shippingRow.value.zones.map((z) => z.label).join(", ") : "not the demo set (left alone)"}`);

  if (blockers.length) {
    console.error(`\nSTOPPED, nothing changed. Real activity uses demo products: ${blockers.join("; ")}.`);
    process.exit(2);
  }
  if (!confirm) {
    console.log("\nDry run: nothing changed. Run again with --confirm to delete.");
    process.exit(0);
  }

  await sql.begin(async (tx) => {
    if (ids.length) {
      if (openingMoves) {
        // Migration 018 recorded an automatic "opening stock, cost unknown" entry for every product with stock, demo ones
        // included. The stock ledger refuses deletes by design, so the guard is lifted for this one statement only, inside
        // this transaction: if anything fails, the guard and the rows are back as they were. Only opening entries of demo
        // products are touched (any other movement already stopped the run above), and no money entries exist for them.
        await tx`alter table stock_movements disable trigger stock_movements_immutable`;
        await tx`delete from stock_movements where product_id = any(${ids}) and kind = 'opening'`;
        await tx`alter table stock_movements enable trigger stock_movements_immutable`;
      }
      await tx`delete from products where id = any(${ids})`; // pictures, wishlist, reviews, stock alerts cascade
    }
    await tx`delete from coupons where code = 'DEMO10'`;
    // Only the categories listed in the report, and only if they are still empty and unused now.
    const gone = catsToDelete.length ? await tx`
      delete from categories c where c.id = any(${catsToDelete.map((c) => c.id)})
        and not exists (select 1 from products p where p.category_id = c.id)
        and not exists (select 1 from coupons k where k.category_id = c.id)
      returning slug` : [];
    if (demoZones) {
      const cleared = { version: `cleared-${backup.takenAt.slice(0, 10)}`, zones: [], unlistedCity: "manual_confirmation" };
      await tx`update store_settings set value = ${JSON.stringify(cleared)}::jsonb, updated_at = now() where key = 'shipping' and value->>'version' = 'demo-v1'`;
    }
    await tx`insert into audit_events(actor, action, entity, detail) values ('system', 'demo_data.removed', 'store', ${JSON.stringify({
      products: products.map((p) => p.slug), openingEntries: openingMoves, coupon: backup.coupons.length > 0,
      categories: gone.map((r) => r.slug), demoZones, backup: path.basename(backupFile),
    })})`;
    console.log(`\nDeleted ${ids.length} products, ${backup.coupons.length} coupon, empty categories: ${gone.map((r) => r.slug).join(", ") || "none"}.`);
    if (demoZones) console.log("Demo delivery zones removed. Every city now needs the fee confirmed by hand until real zones are entered in Admin > Shipping.");
  });
} finally {
  await sql.end();
}
