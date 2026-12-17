import { revalidatePath } from "next/cache";

/**
 * The public pages are cached (ISR). Call this after anything a shopper can see changes (a product, its stock or price,
 * a category, a review, the store's settings, delivery zones, a policy, a guide), so the next visit rebuilds them
 * instead of waiting for their timed refresh. Only for server actions and route handlers.
 */
export function refreshStorefront() {
  revalidatePath("/", "layout");
}
