import { describe, expect, it } from "vitest";
import {
  describeCart,
  orderIdFor,
  priceCart,
  SHIPPING_CENTS,
  validateCheckout,
} from "../src/cart.js";
import { searchCatalog, suggestPairings } from "../src/catalog.js";

describe("searchCatalog", () => {
  it("matches every query term across title, summary and tags", () => {
    const ids = searchCatalog({ query: "waterproof winter" }).map((p) => p.id);
    expect(ids).toEqual(["fw-hike-01", "jk-shell-01"]);
  });

  it("applies category and price filters", () => {
    const res = searchCatalog({ category: "jackets", maxPriceCents: 10000 });
    expect(res.map((p) => p.id).sort()).toEqual(["jk-fleece-01", "jk-wind-01"]);
  });

  it("can hide out-of-stock items", () => {
    const res = searchCatalog({ category: "footwear", inStockOnly: true });
    expect(res.some((p) => p.stock === 0)).toBe(false);
  });
});

describe("suggestPairings", () => {
  it("ranks items that pair with several cart items first and skips the cart", () => {
    const ids = suggestPairings(["fw-trail-01", "pk-vest-01"]).map((p) => p.id);
    expect(ids[0]).toBe("jk-wind-01");
    expect(ids).not.toContain("fw-trail-01");
    expect(ids).not.toContain("pk-vest-01");
  });

  it("never suggests out-of-stock products", () => {
    const ids = suggestPairings(["cp-tent-01"]).map((p) => p.id);
    expect(ids).not.toContain("fw-camp-01");
  });
});

describe("priceCart", () => {
  it("charges shipping below the free-shipping threshold", () => {
    const p = priceCart({ "cp-stove-01": 1 });
    expect(p.subtotalCents).toBe(4900);
    expect(p.shippingCents).toBe(SHIPPING_CENTS);
    expect(p.taxCents).toBe(392);
    expect(p.totalCents).toBe(4900 + SHIPPING_CENTS + 392);
  });

  it("ships free above the threshold and ignores unknown ids", () => {
    const p = priceCart({ "jk-shell-01": 1, "nope-404": 3 });
    expect(p.lines).toHaveLength(1);
    expect(p.shippingCents).toBe(0);
  });

  it("narrates the cart for the model", () => {
    expect(describeCart({})).toBe("Cart is empty");
    expect(describeCart({ "fw-trail-01": 2 })).toMatch(
      /^Cart: 2x Ridgeline Trail Runner \(fw-trail-01\); total \$/,
    );
  });
});

describe("checkout rules", () => {
  it("rejects empty carts, unknown ids and over-stock quantities", () => {
    expect(validateCheckout({})).toEqual([{ id: "*", reason: "cart is empty" }]);
    const problems = validateCheckout({
      "fw-camp-01": 1,
      "cp-tent-01": 4,
      "x-1": 1,
    });
    expect(problems.map((p) => p.reason)).toEqual([
      "out of stock",
      "only 3 left",
      "unknown product",
    ]);
  });

  it("derives a stable order id independent of key order", () => {
    expect(orderIdFor({ a: 1, b: 2 })).toBe(orderIdFor({ b: 2, a: 1 }));
    expect(orderIdFor({ a: 1 })).not.toBe(orderIdFor({ a: 2 }));
  });
});
