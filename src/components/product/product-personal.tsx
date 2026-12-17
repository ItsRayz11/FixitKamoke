"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KeepForm } from "@/components/admin/keep-form";
import { useSignedIn } from "@/lib/client/signed-in";
import type { ProductState } from "@/app/api/me/product/route";
import { submitReviewAction, toggleWishlistFromProduct } from "@/app/(shop)/product/[slug]/actions";

/**
 * The per-person parts of a product page (wishlist, writing a review, the message after sending one). The page around
 * them is cached and identical for everyone; these ask the server only when the "signed in" hint is there.
 */
function useProductState(productId: string, refreshKey: string): ProductState | null {
  const signedIn = useSignedIn();
  const [state, setState] = useState<ProductState | null>(null);
  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    fetch(`/api/me/product?id=${encodeURIComponent(productId)}`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<ProductState>) : null))
      .then((s) => { if (live && s) setState(s); })
      .catch(() => {});
    return () => { live = false; };
  }, [signedIn, productId, refreshKey]);
  return signedIn ? state : { signedIn: false };
}

const loginFor = (slug: string) => `/account/login?next=${encodeURIComponent(`/product/${slug}`)}`;

export function WishlistButton({ productId, slug }: { productId: string; slug: string }) {
  const router = useRouter();
  const state = useProductState(productId, "");
  const [saved, setSaved] = useState<boolean | null>(null);
  const [pending, start] = useTransition();
  const isSaved = saved ?? (state?.signedIn ? state.saved : false);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(async () => {
        const r = await toggleWishlistFromProduct(productId);
        if (r === "signin") router.push(loginFor(slug));
        else setSaved(r === "saved");
      })}
      className="min-h-11 text-sm font-semibold underline underline-offset-4 disabled:opacity-60"
    >
      {isSaved ? "Saved to your wishlist (remove)" : "Save to wishlist"}
    </button>
  );
}

export function ReviewArea({ productId, slug }: { productId: string; slug: string }) {
  const sp = useSearchParams();
  const ok = sp.get("ok");
  const error = sp.get("error");
  const state = useProductState(productId, `${ok ?? ""}|${error ?? ""}`);
  const review = state?.signedIn ? state.review : null;
  return (
    <>
      {ok && <p role="status" className="mt-3 rounded-[var(--radius-sm)] bg-green-pale p-3 text-sm font-semibold text-ok">{ok}</p>}
      {error && <p role="alert" className="mt-3 rounded-[var(--radius-sm)] bg-[#fbe9e5] p-3 text-sm font-semibold text-danger">{error}</p>}
      {review === "yes" && (
        <KeepForm action={submitReviewAction} className="mt-4 space-y-3 border border-line bg-surface p-4">
          <h3 className="font-bold">Write a review</h3>
          <input type="hidden" name="productId" value={productId} /><input type="hidden" name="slug" value={slug} />
          <div><label htmlFor="rating" className="text-sm font-semibold">Rating</label>
            <select id="rating" name="rating" className="mt-1 h-11 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-3 text-base" defaultValue="">
              <option value="" disabled>Choose…</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n === 1 ? "" : "s"}</option>)}
            </select></div>
          <div><label htmlFor="body" className="text-sm font-semibold">Your review</label><textarea id="body" name="body" required rows={4} className="mt-1 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-2 text-base" /></div>
          <button className="btn btn-primary">Submit review</button>
          <p className="text-xs text-muted">Reviews are checked by our team before they appear.</p>
        </KeepForm>
      )}
      {review === "not_purchased" && <p className="mt-3 text-xs text-muted">Signed-in customers who have received this product can leave a review.</p>}
    </>
  );
}
