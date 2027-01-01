import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";

const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
function load(path, deps = {}) {
  const { outputText, diagnostics } = ts.transpileModule(source(path), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
    fileName: path,
    reportDiagnostics: true,
  });
  assert.equal(diagnostics.filter((d) => d.category === ts.DiagnosticCategory.Error).length, 0);
  const mod = { exports: {} };
  const modules = { "react/jsx-runtime": jsxRuntime, ...deps };
  new Function("module", "exports", "require", outputText)(
    mod, mod.exports, (name) => {
      if (!(name in modules)) throw new Error(`Unexpected dependency: ${name}`);
      return modules[name];
    }
  );
  return mod.exports;
}

const collections = load("src/lib/jewelleryCollections.ts");
const seo = load("src/lib/jewellerySeo.ts", { "./jewelleryCollections": collections });
const origin = { STORE_INDEXABLE: true, STORE_ORIGIN: "https://test.example.invalid" };
const testProducts = seo.PUBLIC_JEWELLERY_COLLECTIONS.flatMap((name, group) =>
  Array.from({ length: 4 }, (_, i) => ({
    id: 1000 + group * 10 + i,
    name: `${name} fixture ${i + 1}`,
    category: name,
    price: 100,
    image: "/test.jpg",
  }))
);
const link = ({ children, ...props }) => jsxRuntime.jsx("a", { ...props, children });
const page = load("app/jewellery/page.tsx", {
  "@/src/lib/storeOrigin": origin,
  "@/app/components/StoreStructuredData": () => null,
  "next/link": link,
  "@/src/lib/getProducts": { getProducts: async () => testProducts },
  "../components/ProductCard": ({ product }) => jsxRuntime.jsx("article", { children: product.name }),
  "@/src/lib/jewelleryCollections": collections,
  "@/src/lib/jewellerySeo": seo,
});

test("every real collection has its own canonical; unknown and repeated values canonicalize to the overview", async () => {
  const root = await page.generateMetadata({ searchParams: Promise.resolve({}) });
  assert.equal(root.alternates.canonical, "/jewellery");
  for (const name of seo.PUBLIC_JEWELLERY_COLLECTIONS) {
    const meta = await page.generateMetadata({ searchParams: Promise.resolve({ collection: name }) });
    assert.equal(meta.alternates.canonical, `/jewellery?collection=${encodeURIComponent(name)}`);
    assert.equal(meta.openGraph.url, meta.alternates.canonical);
    assert.notEqual(meta.title, root.title);
  }
  for (const value of ["unknown", ["Bridal Sets", "Long Harams"], ""]) {
    const meta = await page.generateMetadata({ searchParams: Promise.resolve({ collection: value }) });
    assert.equal(meta.alternates.canonical, "/jewellery");
    assert.equal(meta.title, root.title);
  }
});

test("jewellery overview and Bridal Sets pages render genuinely distinct content without dropping products", async () => {
  const root = renderToStaticMarkup(await page.default({ searchParams: Promise.resolve({}) }));
  assert.match(root, /Explore Our Jewellery Collections/);
  assert.match(root, /Long Harams fixture 1/);
  assert.doesNotMatch(root, /Bridal Sets fixture 4/);
  const bridal = renderToStaticMarkup(await page.default({ searchParams: Promise.resolve({ collection: "Bridal Sets" }) }));
  assert.match(bridal, /<h1[^>]*>Bridal Sets<\/h1>/);
  assert.match(bridal, /Bridal Sets fixture 4/);
  assert.doesNotMatch(bridal, /Long Harams fixture 1/);
});

test("sitemap includes all six canonical collection URLs exactly once", async () => {
  const sitemap = load("app/sitemap.ts", {
    "@/src/lib/storeOrigin": origin,
    "@/src/lib/getProducts": { getProducts: async () => testProducts },
    "@/src/lib/jewellerySeo": seo,
  });
  const urls = (await sitemap.default()).map((item) => item.url);
  assert.equal(urls.length, new Set(urls).size);
  for (const name of seo.PUBLIC_JEWELLERY_COLLECTIONS) {
    assert.ok(urls.includes(origin.STORE_ORIGIN + seo.jewelleryCollectionPath(name)));
  }
  for (const product of testProducts) assert.ok(urls.includes(origin.STORE_ORIGIN + "/product/" + product.id));
});

test("wishlist has its own metadata and remains noindex when production indexing is enabled", () => {
  const { metadata } = load("app/wishlist/layout.tsx", { "@/src/lib/storeOrigin": origin });
  assert.equal(metadata.title, "My Wishlist");
  assert.equal(metadata.alternates.canonical, "/wishlist");
  assert.deepEqual(metadata.robots, { index: false, follow: true });
});

test("reviews render according to runtime flag and offer the approved WhatsApp fallback when disabled", async () => {
  let requests = 0;
  const whatsapp = load("src/lib/storeWhatsApp.ts");
  const reviews = load("app/reviews/page.tsx", {
    "next/link": link,
    "next/server": { connection: async () => { requests++; } },
    "@/src/lib/storeWhatsApp": whatsapp,
    "./CustomerReviewForm": { __esModule: true, default: () => jsxRuntime.jsx("form", { children: "Consent-based review form" }) },
  });
  const original = process.env.NODE_ENV;
  const previous = process.env.CUSTOMER_REVIEWS_ENABLED;
  try {
    process.env.NODE_ENV = "production";
    process.env.CUSTOMER_REVIEWS_ENABLED = "false";
    const disabled = renderToStaticMarkup(await reviews.default());
    assert.match(disabled, /Share feedback on WhatsApp/);
    assert.match(disabled, /wa\.me\/918618848949/);
    assert.doesNotMatch(disabled, /Consent-based review form/);
    process.env.CUSTOMER_REVIEWS_ENABLED = "true";
    const enabled = renderToStaticMarkup(await reviews.default());
    assert.match(enabled, /Consent-based review form/);
    assert.doesNotMatch(enabled, /temporarily unavailable/);
    assert.equal(requests, 2);
    // Existing API gate, consent requirement and pending moderation stay intact.
    const api = source("app/api/reviews/route.ts");
    assert.match(api, /CUSTOMER_REVIEWS_ENABLED !== "true"/);
    assert.match(api, /consentToPublish !== true/);
    assert.match(api, /'pending', 'website', TRUE/);
  } finally {
    if (original === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = original;
    if (previous === undefined) delete process.env.CUSTOMER_REVIEWS_ENABLED; else process.env.CUSTOMER_REVIEWS_ENABLED = previous;
  }
});

test("store year rolls over at midnight IST regardless of server timezone", () => {
  const { getStoreYear } = load("src/lib/storeClock.ts");
  assert.equal(getStoreYear(new Date("2026-12-31T18:29:59Z")), 2026);
  assert.equal(getStoreYear(new Date("2026-12-31T18:30:00Z")), 2027);
  assert.match(source("app/components/CopyrightYear.tsx"), /useSyncExternalStore\(subscribe, getStoreYear/);
});

const { createQuotaAwareVisualSearchCache } = load("src/lib/visualSearchCache.ts");
test("model cache keeps successful writes and skips oversized files without dropping cached reads", async () => {
  const writes = [];
  const existing = new Response("cached");
  const cache = createQuotaAwareVisualSearchCache({
    match: async () => existing,
    put: async (key) => { writes.push(key); },
    delete: async () => true,
  }, async () => ({ quota: 1000, usage: 800 }));
  await cache.put("small", new Response("abc", { headers: { "content-length": "3" } }));
  await cache.put("large", new Response("x", { headers: { "content-length": "500" } }));
  assert.deepEqual(writes, ["small"]);
  assert.equal(await cache.match("existing"), existing);
  assert.equal(await cache.delete("existing"), true);
});

test("a quota exception stops further writes, but a different failure is not hidden", async () => {
  let writeCount = 0;
  const existing = new Response("cached");
  const cache = createQuotaAwareVisualSearchCache({
    match: async () => existing,
    put: async () => { writeCount++; throw new DOMException("quota filled", "QuotaExceededError"); },
    delete: async () => true,
  });
  await cache.put("one", new Response("data"));
  await cache.put("two", new Response("data"));
  assert.equal(writeCount, 1);
  assert.equal(await cache.match("existing"), existing);
  const other = createQuotaAwareVisualSearchCache({
    match: async () => undefined,
    put: async () => { throw new Error("unrelated failure"); },
    delete: async () => false,
  });
  await assert.rejects(other.put("one", new Response("data")), /unrelated failure/);
});
