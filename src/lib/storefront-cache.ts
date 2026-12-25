import { revalidatePath } from "next/cache";

/**
 * The public pages are cached (ISR). Call this after anything a shopper can see changes (a product, its stock or price,
 * a category, a review, the store's settings, delivery zones, a policy, a guide), so the next visit rebuilds them
 * instead of waiting for their timed refresh. Only for server actions and route handlers.
 */
export function refreshStorefront() {
  revalidatePath("/", "layout");
}

/**
 * Only the pages that show stock: home, category and product pages. For changes that are about stock alone (an order placed,
 * an unpaid order cancelled), so a busy day of orders does not also rebuild the guides, policies and other pages each time.
 */
export function refreshStock() {
  // Route patterns must include the route group, or they match nothing (measured: without "(shop)" the product page kept its old stock).
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/(shop)/category/[slug]", "page");
  revalidatePath("/(shop)/product/[slug]", "page");
}
