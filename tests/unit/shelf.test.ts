import { describe, expect, it } from "vitest";
import { lowestPrice, offerFacts, type ShelfPrice } from "@/lib/domain/shelf";
import { markdownToText, withoutTitle } from "@/lib/markdown";

const p = (item: string, price: number, salePrice: number | null = null, saleEndsAt: number | null = null, categorySlug = "power"): ShelfPrice => ({ item, price, salePrice, saleEndsAt, categorySlug });

describe("shelf facts on the home banner", () => {
  it("finds the lowest price over every finish, and when it stops being sure", () => {
    expect(lowestPrice([p("bank", 3000), p("bank", 2400), p("x", 10, null, null, "audio")], "power")).toEqual({ price: 2400, until: null });
    expect(lowestPrice([p("a", 3000), p("b", 4000, 2000, 500)], "power")).toEqual({ price: 2000, until: 500 });
    expect(lowestPrice([p("a", 3000)], "audio")).toBeNull();
  });
  it("counts a product once, and knows when the numbers and the whole offer end", () => {
    expect(offerFacts([p("a", 100, 60, 900), p("a", 100, 90, 900), p("b", 100, 95, 500), p("c", 100)])).toEqual({ count: 2, cut: 40, exactUntil: 500, overAt: 900 });
    expect(offerFacts([p("a", 100, 60, 900), p("b", 100, 95)])).toMatchObject({ exactUntil: 900, overAt: null });
    expect(offerFacts([p("c", 100)]).count).toBe(0);
  });
});

describe("a blurb under the product's title", () => {
  it("drops only a first line that is the name itself", () => {
    expect(markdownToText(withoutTitle("## Wireless Mouse\n\nSilent click.", "Wireless Mouse"))).toBe("Silent click.");
    expect(withoutTitle("Wireless Mouse with a silent click", "Wireless Mouse")).toBe("Wireless Mouse with a silent click");
    expect(withoutTitle("This Wireless Mouse works up to 10 m away.", "Wireless Mouse")).toContain("This Wireless Mouse works");
  });
});
