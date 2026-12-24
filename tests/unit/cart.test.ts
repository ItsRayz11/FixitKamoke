import { describe, expect, it } from "vitest";
import { cartBlocked, cartLine, cartView, nextQuantity, withQuantities } from "@/lib/domain/cart";

const line = (productId: string, quantity: number, stock = 5, unitPrice = 100, regularPrice = 150) =>
  cartLine({ productId, slug: productId, name: productId, image: null, sampleImage: false, unitPrice, regularPrice, quantity, stock });

describe("the cart between server answers", () => {
  const view = cartView([line("a", 1), line("b", 2, 2, 50, 50)], ["gone"]);
  it("adds up totals and sale savings", () => expect(view).toMatchObject({ subtotal: 200, regularTotal: 250, saleSavings: 50 }));
  it("shows the quantities the customer has now, with their totals", () => {
    const v = withQuantities(view, [{ productId: "a", quantity: 4 }, { productId: "b", quantity: 2 }, { productId: "gone", quantity: 1 }]);
    expect(v.lines.map((l) => [l.quantity, l.lineTotal])).toEqual([[4, 400], [2, 100]]);
    expect(v).toMatchObject({ subtotal: 500, saleSavings: 200, missing: ["gone"] });
  });
  it("drops removed lines at once and leaves out what the server has not described", () => {
    const v = withQuantities(view, [{ productId: "b", quantity: 1 }, { productId: "new", quantity: 1 }]);
    expect(v.lines.map((l) => l.productId)).toEqual(["b"]);
    expect(v.missing).toEqual([]);
  });
  it("blocks checkout for too many, sold out and missing products", () => {
    expect(line("a", 6).problem).toBe("Only 5 available");
    expect(line("a", 1, 0).problem).toBe("Out of stock");
    expect(cartBlocked(cartView([line("a", 6)], []))).toBe(true);
    expect(cartBlocked(cartView([line("a", 1)], ["gone"]))).toBe(true);
    expect(cartBlocked(cartView([line("a", 5)], []))).toBe(false);
  });
  it("steps within the stock, and comes down to it in one tap", () => {
    expect([nextQuantity(1, 1, 5), nextQuantity(5, 1, 5), nextQuantity(9, 1, 5)]).toEqual([2, 5, 9]);
    expect([nextQuantity(3, -1, 5), nextQuantity(50, -1, 5), nextQuantity(2, -1, 0), nextQuantity(1, -1, 5)]).toEqual([2, 5, 1, 0]);
  });
});
