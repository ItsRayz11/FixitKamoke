import { NextResponse, type NextRequest } from "next/server";
import { getCustomer } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { canReview } from "@/lib/reviews";

export type ProductState = { signedIn: false } | { signedIn: true; saved: boolean; review: "yes" | "not_purchased" | "already" };

/**
 * The signed-in customer's own state for one product (wishlist, may they review it). The product page itself is cached
 * and the same for everyone, so this small per-person part is asked for from the browser, and only when the readable
 * "signed in" hint says there is a session to look up.
 */
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const none = NextResponse.json({ signedIn: false } satisfies ProductState, { headers: { "Cache-Control": "private, no-store" } });
  if (!/^[0-9a-f-]{36}$/i.test(id)) return none;
  const c = await getCustomer();
  if (!c) return none;
  const db = await getDb();
  const [saved, review] = await Promise.all([
    db.query("select 1 from wishlist_items where customer_id = $1 and product_id = $2", [c.id, id]).then((r) => r.length > 0),
    canReview(db, c.id, id),
  ]);
  return NextResponse.json({ signedIn: true, saved, review } satisfies ProductState, { headers: { "Cache-Control": "private, no-store" } });
}
