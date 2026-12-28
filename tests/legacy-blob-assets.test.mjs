import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { test } from "node:test";
import { NextRequest } from "next/server.js";
import ts from "typescript";

const nodeRequire = createRequire(import.meta.url);
function load(path, dependencies = {}) {
  const { outputText } = ts.transpileModule(
    readFileSync(new URL(`../${path}`, import.meta.url), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }
  );
  const mod = { exports: {} };
  new Function("module", "exports", "require", outputText)(
    mod, mod.exports, (name) => dependencies[name] ?? nodeRequire(name)
  );
  return mod.exports;
}

const resolver = load("src/lib/legacyBlobAssets.ts");
const { LEGACY_BLOB_ASSETS: assets, resolveLegacyBlobImage, withBundledProductImage } = resolver;
const flag = "NEXT_PUBLIC_USE_BUNDLED_LEGACY_BLOB_ASSETS";

async function withGate(value, fn) {
  const previous = process.env[flag];
  if (value === undefined) delete process.env[flag];
  else process.env[flag] = value;
  try { return await fn(); }
  finally {
    if (previous === undefined) delete process.env[flag];
    else process.env[flag] = previous;
  }
}

function fixture(id, image = assets[id]?.source ?? "/fixture.jpg") {
  return Object.freeze({
    id, name: `Synthetic product ${id}`, category: "Jewellery", price: 470,
    stockQuantity: 2, description: "Synthetic fixture description", image, isVisible: true,
  });
}

function dimensions(bytes, mime) {
  if (mime === "image/png") {
    assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  }
  assert.equal(mime, "image/jpeg");
  assert.equal(bytes.subarray(0, 2).toString("hex"), "ffd8");
  const sof = new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
  for (let offset = 2; offset < bytes.length;) {
    assert.equal(bytes[offset++], 0xff);
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (sof.has(marker)) return [bytes.readUInt16BE(offset+5), bytes.readUInt16BE(offset+3)];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    offset += bytes.readUInt16BE(offset);
  }
  throw new Error("JPEG frame dimensions not found");
}

test("all nineteen bundled files match recorded original bytes, hashes and image dimensions", () => {
  const entries = Object.entries(assets);
  assert.deepEqual(entries.map(([id]) => Number(id)), [22,23,24,33,34,35,37,39,40,41,42,43,44,45,46,47,48,49,50]);
  assert.equal(new Set(entries.map(([, a]) => a.source)).size, 19);
  assert.equal(new Set(entries.map(([, a]) => a.path)).size, 19);
  let total = 0;
  for (const [id, asset] of entries) {
    assert.match(asset.source, /^https:\/\/x9uetgt5sjp0nmjw\.public\.blob\.vercel-storage\.com\//);
    assert.match(asset.path, new RegExp(`^/products/legacy-blob/${id}-[a-f0-9]{12}\\.(png|jpg)$`));
    const bytes = readFileSync(new URL(`../public${asset.path}`, import.meta.url));
    assert.equal(bytes.length, asset.bytes, id);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256, id);
    assert.deepEqual(dimensions(bytes, asset.mime), [asset.width, asset.height], id);
    total += bytes.length;
  }
  assert.equal(total, 8_284_149);
});

test("default / false asset gate preserves Vercel URLs and object identity", async () => {
  for (const value of [undefined, "false", "TRUE"]) {
    await withGate(value, () => {
      for (const id of Object.keys(assets).map(Number)) {
        const p = fixture(id);
        assert.equal(resolveLegacyBlobImage(id, p.image), p.image);
        assert.equal(withBundledProductImage(p), p);
      }
    });
  }
});

test("opted-in reads resolve only canonical matching ID plus exact original URL", async () => {
  await withGate("true", () => {
    for (const [id, asset] of Object.entries(assets)) {
      const numericId = Number(id);
      const p = fixture(numericId);
      const displayed = withBundledProductImage(p);
      assert.deepEqual(displayed, { ...p, image: asset.path });
      assert.equal(p.image, asset.source);
      assert.equal(resolveLegacyBlobImage(id, asset.source), asset.path);
      for (const wrong of [`0${id}`, `${id}.0`, 999]) {
        assert.equal(resolveLegacyBlobImage(wrong, asset.source), asset.source);
      }
      assert.equal(resolveLegacyBlobImage(Number(id), asset.source + "?changed=true"), asset.source + "?changed=true");
      assert.equal(resolveLegacyBlobImage(Number(id), "https://res.cloudinary.com/example/owner-edit.png"), "https://res.cloudinary.com/example/owner-edit.png");
    }
    const nonLegacy = fixture(99);
    assert.equal(withBundledProductImage(nonLegacy), nonLegacy);
  });
});

test("public listing, detail, server catalogue and Google feed resolve image without changing other fields or data", async () => {
  await withGate("true", async () => {
    const original = fixture(23);
    let updateCalls = 0;
    const service = {
      getVisibleProducts: async () => [original],
      getProducts: async () => [original],
      getProductById: async () => original,
      updateProduct: async () => { updateCalls++; throw new Error("Unexpected write"); },
    };
    const deps = {
      "@/src/services/productService": service,
      "@/src/lib/legacyBlobAssets": resolver,
      "@/src/lib/requireAdmin": { requireAdmin: async () => ({ ok: true }) },
      "@/src/lib/logger": { logError: () => {} },
      "@/src/lib/validateStockQuantity": {},
    };
    const intended = { ...original, image: assets[23].path };
    const listing = load("app/api/products/route.ts", deps).GET;
    const detail = load("app/api/products/[id]/route.ts", deps).GET;
    const admin = load("app/api/admin/products/route.ts", deps).GET;
    const copy = load("src/lib/getProducts.ts", deps);
    const origin = load("src/lib/storeOrigin.ts", {}).STORE_ORIGIN;
    const feed = load("app/api/google-shopping-feed/route.ts", { "@/src/lib/getProducts": copy, "@/src/lib/storeOrigin": { STORE_ORIGIN: origin } }).GET;
    assert.deepEqual(await (await listing(new NextRequest("https://preview.example/api/products"))).json(), [intended]);
    assert.deepEqual(await (await detail(new NextRequest("https://preview.example/api/products/23"), { params: Promise.resolve({ id: "23" }) })).json(), intended);
    assert.deepEqual(await copy.getProducts(), [intended]);
    assert.deepEqual(await (await admin()).json(), [original]);
    const response = await feed();
    assert.equal(response.status, 200);
    const xml = await response.text();
    assert.match(xml, /<g:id>23<\/g:id>/);
    assert.match(xml, /<g:price>470\.00 INR<\/g:price>/);
    assert.match(xml, /<g:availability>in_stock<\/g:availability>/);
    assert.ok(xml.includes(origin + assets[23].path));
    assert.ok(xml.includes(origin + "/product/23"));
    assert.ok(!xml.includes(assets[23].source));
    assert.equal(original.image, assets[23].source);
    assert.equal(updateCalls, 0);
  });
});

test("admin PUT that does not change image retains original stored URL with bundling enabled", async () => {
  await withGate("true", async () => {
    const original = fixture(23);
    const writes = [];
    const detail = load("app/api/products/[id]/route.ts", {
      "@/src/services/productService": {
        getProductById: async () => original,
        updateProduct: async (id, product) => { writes.push({id, product}); return {...product, id}; },
      },
      "@/src/lib/legacyBlobAssets": resolver,
      "@/src/lib/requireAdmin": { requireAdmin: async () => ({ ok: true }) },
      "@/src/lib/logger": { logError: () => {} },
      "@/src/lib/validateStockQuantity": {},
    });
    const req = new NextRequest("https://preview.example/api/products/23", {
      method: "PUT", headers: {"Content-Type": "application/json"},
      body: JSON.stringify({ name: "Owner changed name" }),
    });
    const response = await detail.PUT(req, {params: Promise.resolve({id: "23"})});
    assert.equal(response.status, 200);
    assert.equal(writes.length, 1);
    assert.equal(writes[0].product.image, assets[23].source);
    assert.equal(writes[0].product.price, original.price);
    assert.equal(writes[0].product.stockQuantity, original.stockQuantity);
  });
});

test("admin preview renders resolved image while editing raw URL; repository is unaffected", () => {
  const src = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const form = src("app/admin/components/ProductFormPanel.tsx");
  assert.match(form, /image: product\.image,/);
  assert.match(form, /src=\{editing \? resolveLegacyBlobImage\(editing\.id, preview\) : preview\}/);
  assert.match(form, /value=\{form\.image\}/);
  assert.match(src("app/admin/components/InventoryTable.tsx"), /src=\{resolveLegacyBlobImage\(product\.id, product\.image\)\}/);
  for (const path of ["src/services/productService.ts", "src/repositories/postgresProductRepository.ts"]) {
    assert.doesNotMatch(src(path), /legacyBlobAssets|withBundledProductImage|resolveLegacyBlobImage/);
  }
});
