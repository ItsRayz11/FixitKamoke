"use server";

import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { getDb } from "@/lib/db";
import { getCustomer } from "@/lib/auth/session";
import { flash } from "@/lib/admin/flash";
import { ReviewError, submitReview } from "@/lib/reviews";
import { toggleWishlist } from "@/lib/customers/customers";

export async function submitReviewAction(form: FormData) {
  const slug = String(form.get("slug") ?? "");
  const productId = String(form.get("productId") ?? "");
  const back = `/product/${slug}`;
  const c = await getCustomer();
  if (!c) redirect(`/account/login?next=${encodeURIComponent(back)}`);
  try {
    await submitReview(await getDb(), c, productId, { rating: Number(form.get("rating")), body: String(form.get("body") ?? "") });
  } catch (e) {
    if (e instanceof ReviewError) flash(back, { error: e.message });
    if (e instanceof ZodError) flash(back, { error: e.issues[0]?.message ?? "Please check your review." });
    throw e;
  }
  flash(back, { ok: "Thank you. Your review will appear once our team has approved it." });
}

/**
 * Wishlist toggle for the cached product page: called from the browser, answers with the new state instead of
 * redirecting, so the page never has to be rendered per person. "signin" means there is no session.
 */
export async function toggleWishlistFromProduct(productId: string): Promise<"saved" | "removed" | "signin"> {
  const c = await getCustomer();
  if (!c) return "signin";
  if (!/^[0-9a-f-]{36}$/i.test(productId)) return "removed";
  return (await toggleWishlist(await getDb(), c.id, productId)) ? "saved" : "removed";
}
