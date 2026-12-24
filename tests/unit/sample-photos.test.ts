import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolvePhoto, resolvePhotos, shownBrand } from "@/lib/domain/sample-photos";
import { kindVisual } from "@/lib/domain/kind-visuals";
import { faultFromSearch } from "@/lib/domain/repair-faults";

describe("sample photos", () => {
  it("swaps a drawing for a labelled sample whose file exists", () => {
    const r = resolvePhoto("/products/wireless-mouse.svg", "Wireless Mouse")!;
    expect(r).toEqual({ url: "/images/samples/wireless-mouse.webp", alt: "Sample photo: Wireless Mouse", sample: true });
    expect(existsSync(`public${r.url}`)).toBe(true);
  });
  it("drops a drawing with no fair stand-in and never touches a real photo", () => {
    expect(resolvePhoto("/products/bluetooth-neckband.svg", "x")).toBeNull();
    const own = { url: "https://res.cloudinary.com/a/image/upload/v1/x.jpg", alt: "Mine" };
    expect(resolvePhotos([own, { url: "/products/bluetooth-neckband.svg", alt: "x" }])).toEqual([own]);
    expect(resolvePhoto("/demo/stand-silver.svg", "d")).toEqual({ url: "/demo/stand-silver.svg", alt: "d" });
  });
  it("drops the samples once one real photo exists, wherever it stands", () => {
    const own = { url: "https://res.cloudinary.com/a/image/upload/v1/x.jpg", alt: "Mine" };
    expect(resolvePhotos([{ url: "/products/wireless-mouse.svg", alt: "x" }, own])).toEqual([own]);
  });
  it("hides brands that say nothing", () => {
    expect(shownBrand("Generic")).toBeNull();
    expect(shownBrand("Anker")).toBe("Anker");
  });
});

describe("kinds and faults", () => {
  it("gives every live kind a banner whose files exist, and an unknown kind none", () => {
    for (const [n, s, b] of [["Audio", "audio", "audio"], ["Chargers & Cables", "chargers-cables", "cables"], ["Power Banks", "power-banks", "power"], ["Mouse & Keyboards", "mouse-keyboards", "desk"]]) {
      const v = kindVisual(n, s)!;
      expect(v.banner).toBe(b);
      for (const f of [`banners/${v.banner}-800`, `banners/${v.banner}-1400`, `kinds/${v.tile}`]) expect(existsSync(`public/images/${f}.webp`)).toBe(true);
    }
    expect(kindVisual("Cases & Protection", "cases-protection")).toBeNull();
  });
  it("reads only known faults from the address", () => {
    expect(faultFromSearch("?fault=screen")).toBe("Cracked screen");
    expect(faultFromSearch("?fault=<script>")).toBeNull();
  });
});
