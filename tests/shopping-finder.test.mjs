import test from "node:test";
import assert from "node:assert/strict";
import { findShoppingProducts, parseFinderFilters } from "../src/lib/shoppingFinder.ts";

const options = (x) => parseFinderFilters(new URLSearchParams(x));
const product = (id, extra = {}) => ({
  id, name: "Temple Necklace", description: "For a wedding",
  category: "Imitation Jewellery → Temple Jewellery", price: 1500, image: "item.jpg",
  stockQuantity: 2, isVisible: true, ...extra,
});

test("returns at most three matching products, with public fields and inclusive budget", () => {
  const products = [
    product(9), product(2), product(3, { price: 1200 }), product(4),
    product(5, { stockQuantity: 0 }), product(6, { isVisible: false }),
    product(7, { price: 1600 }), product(8, { stockQuantity: null }),
    product(10, { description: "For everyday wear" }), product(11, { category: "Handbags" }),
    product(12, { name: "V1.1 API Test Clutch" }), product(13, { category: "Testing" }),
  ];
  assert.deepEqual(findShoppingProducts(products, options({
    category: "Jewellery", occasion: "Wedding", budget: "1500",
  })), [
    { id: 3, name: "Temple Necklace", price: 1200 },
    { id: 2, name: "Temple Necklace", price: 1500 },
    { id: 4, name: "Temple Necklace", price: 1500 },
  ]);
});

test("handles no matches, optional budget, and invalid options", () => {
  assert.deepEqual(findShoppingProducts([product(1)], options({ budget: "1" })), []);
  assert.equal(options({}).maxPrice, null);
  for (const invalid of [{ budget: "-1" }, { budget: "1.5" }, { budget: "1e8" }, { occasion: "Unknown" }, { category: "Unknown" }]) {
    assert.equal(options(invalid), null);
  }
});
