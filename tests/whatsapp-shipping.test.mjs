import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";

function load(name, dependencies = {}) {
  const source = readFileSync(new URL(`../src/lib/${name}.ts`, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const loadedModule = { exports: {} };
  new Function("module", "exports", "require", outputText)(
    loadedModule, loadedModule.exports, (path) => dependencies[path]
  );
  return loadedModule.exports;
}

const shipping = load("shipping");
const { buildProductWhatsAppOrderMessage: message } = load("whatsappOrder", {
  "./shipping": shipping,
  "./diwaliOffer": load("diwaliOffer"),
});
const product = { id: 97, name: "Temple Haram", price: 1540 };
const now = new Date("2026-12-08T00:00:00.000Z");

test("shipping remains 100 below 2000 and free at 2000 or higher", () => {
  assert.equal(shipping.getShippingCharge(1999.99), 100);
  assert.equal(shipping.getShippingCharge(2000), 0);
  assert.equal(shipping.getShippingCharge(2500), 0);
});

test("WhatsApp drafts show subtotal, shipping, and checkout total separately", () => {
  const draft = message(product, [], now);
  assert.match(draft, /Product subtotal: ₹1,540\nShipping: ₹100\nEstimated total: ₹1,640/);
  assert.match(draft, /confirm product availability, delivery to my PIN code/);
});

test("the selected product is not counted twice when its ID is already in the cart", () => {
  const draft = message(product, [{ ...product, id: "97", quantity: 2 }], now);
  assert.equal((draft.match(/Temple Haram/g) ?? []).length, 1);
  assert.match(draft, /Product subtotal: ₹3,080\nShipping: Free \(subject to delivery availability\)\nEstimated total: ₹3,080/);
});
