/** Only externally hosted product photos qualify. Demo fixtures remain usable in isolated tests. */
export function photoSql(alias: "p" | "products") {
  return `exists (select 1 from product_images pic where pic.product_id=${alias}.id and pic.kind='photo' and pic.url like 'https://%')`;
}

export function storefrontSql(alias: "p" | "products" = "p") {
  const requirePhoto = process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_DEMO_MODE !== "1";
  return `${alias}.published and not ${alias}.archived${requirePhoto ? " and " + photoSql(alias) : ""}`;
}
