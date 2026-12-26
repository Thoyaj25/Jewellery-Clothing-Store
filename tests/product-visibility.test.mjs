import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { NextRequest } from "next/server.js";
import ts from "typescript";

const nodeRequire = createRequire(import.meta.url);

function load(path, dependencies = {}) {
  const source = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const loadedModule = { exports: {} };
  new Function("module", "exports", "require", outputText)(
    loadedModule,
    loadedModule.exports,
    (name) => dependencies[name] ?? nodeRequire(name)
  );
  return loadedModule.exports;
}

const products = [
  { id: 101, name: "Published ring", category: "Ring", price: 500, isVisible: true },
  { id: 102, name: "Hidden ring", category: "Ring", price: 600, isVisible: false },
];

function setup(session = null) {
  let fullInventoryReads = 0;
  const service = {
    getVisibleProducts: async () => products.filter((p) => p.isVisible),
    getProducts: async () => {
      fullInventoryReads++;
      return products;
    },
    getProductById: async (id) => products.find((p) => p.id === id),
  };
  const auth = load("src/lib/requireAdmin.ts", {
    "next-auth": { getServerSession: async () => session },
    "@/src/lib/auth": { authOptions: {} },
  });
  const dependencies = {
    "@/src/services/productService": service,
    "@/src/lib/requireAdmin": auth,
    "@/src/lib/logger": { logError: () => {} },
    "@/src/lib/validateStockQuantity": {},
    "@/src/lib/legacyBlobAssets": load("src/lib/legacyBlobAssets.ts"),
  };
  return {
    listing: load("app/api/products/route.ts", dependencies).GET,
    detail: load("app/api/products/[id]/route.ts", dependencies).GET,
    admin: load("app/api/admin/products/route.ts", dependencies).GET,
    fullInventoryReads: () => fullInventoryReads,
  };
}

test("public list includes only published products before applying filters", async () => {
  const { listing, fullInventoryReads } = setup();
  const request = new NextRequest("https://test.example/api/products?q=ring&min=400");
  const res = await listing(request);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), [products[0]]);
  assert.equal(fullInventoryReads(), 0);
});

test("public details return published products and treat hidden products as missing", async () => {
  const { detail } = setup();
  const req = new NextRequest("https://test.example/api/products");
  const get = (id) => detail(req, { params: Promise.resolve({ id }) });
  const published = await get("101");
  assert.equal(published.status, 200);
  assert.deepEqual(await published.json(), products[0]);
  const hidden = await get("102");
  const missing = await get("103");
  assert.equal(hidden.status, 404);
  assert.equal(missing.status, 404);
  assert.deepEqual(await hidden.json(), await missing.json());
});

test("admin inventory rejects anonymous and non-admin sessions before reading products", async () => {
  for (const [session, status] of [[null, 401], [{ user: { isAdmin: false } }, 403]]) {
    const { admin, fullInventoryReads } = setup(session);
    assert.equal((await admin()).status, status);
    assert.equal(fullInventoryReads(), 0);
  }
});

test("admin inventory includes hidden products and prevents response caching", async () => {
  const { admin } = setup({ user: { isAdmin: true } });
  const res = await admin();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await res.json(), products);
});
