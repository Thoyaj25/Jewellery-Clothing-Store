import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";

function load(path, dependencies) {
  const { outputText } = ts.transpileModule(
    readFileSync(new URL(`../${path}`, import.meta.url), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }
  );
  const loadedModule = { exports: {} };
  new Function("module", "exports", "require", outputText)(
    loadedModule,
    loadedModule.exports,
    (name) => dependencies[name]
  );
  return loadedModule.exports;
}

const original = {
  id: 1,
  name: "Premium Designer Clutch",
  category: "Handbags",
  description: "Elegant designer clutch perfect for special occasions.",
  price: 3999,
  stockQuantity: 3,
  image: "/products/handbags/designer-clutch.jpeg",
};

function setup(products) {
  const copy = load("src/lib/getProducts.ts", {
    "@/src/services/productService": { getVisibleProducts: async () => products },
    "@/src/lib/legacyBlobAssets": load("src/lib/legacyBlobAssets.ts", {}),
  });
  return {
    ...copy,
    feed: load("app/api/google-shopping-feed/route.ts", {
      "@/src/lib/getProducts": copy,
      "@/src/lib/storeOrigin": { STORE_ORIGIN: "https://ultimate-collections-store.vercel.app" },
    }).GET,
  };
}

test("replaces only matching legacy copy, without changing price, image or stock", async () => {
  const copy = setup([original, { ...original, id: 133 }, { ...original, name: "Replacement product" }]);
  const [updated, differentId, differentName] = await copy.getProducts();
  assert.match(updated.description, /clasp closure/);
  assert.deepEqual({ ...updated, description: original.description }, original);
  for (const unchanged of [differentId, differentName]) {
    assert.equal(unchanged.description, original.description);
    assert.equal(copy.isGeneratedProductCopy(unchanged), false);
  }
});

test("preserves admin edits instead of overwriting new descriptions", async () => {
  const edited = { ...original, description: "Updated independently by the owner." };
  const copy = setup([edited]);
  assert.deepEqual(await copy.getProducts(), [edited]);
  assert.equal(copy.isGeneratedProductCopy(edited), false);
});

test("feed emits structured AI copy only where used and escapes other descriptions", async () => {
  const copy = setup([original, { ...original, id: 133, description: "Black & gold" }]);
  const res = await copy.feed();
  assert.equal(res.status, 200);
  const [, updated, regular] = (await res.text()).split("<item>");
  assert.match(updated, /<g:structured_description>[\s\S]+<g:digital_source_type>trained_algorithmic_media<\/g:digital_source_type>[\s\S]+<g:content>.+clasp closure.+<\/g:content>[\s\S]+<\/g:structured_description>/);
  assert.doesNotMatch(updated, /<g:description>/);
  assert.match(updated, /<g:price>3999\.00 INR<\/g:price>/);
  assert.match(regular, /<g:description>Black &amp; gold<\/g:description>/);
  assert.doesNotMatch(regular, /<g:structured_description>/);
});
