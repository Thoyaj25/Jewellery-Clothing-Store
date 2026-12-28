import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
function load(path, env = process.env, mocks = {}) {
  const source = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  }});
  const mod = { exports: {} };
  new Function("module", "exports", "require", "process", outputText)(mod, mod.exports, (name) => Object.hasOwn(mocks, name) ? mocks[name] : require(name), { env });
  return mod.exports;
}

const { resolveStoreOrigin } = load("src/lib/storeOrigin.ts", {});
const { getTrustedClientIp } = load("src/lib/trustedClientIp.ts");
const vercel = { VERCEL: "1" };
const netlify = { TRUSTED_IP_PROVIDER: "netlify" };
const headers = (input = {}) => ({ headers: new Headers(input) });

test("default store origin unchanged; configured HTTPS origin normalized", () => {
  const existing = "https://ultimate-collections-store.vercel.app";
  assert.equal(resolveStoreOrigin(undefined), existing);
  assert.equal(resolveStoreOrigin("https://store.example.test/"), "https://store.example.test");
  assert.equal(load("src/lib/storeOrigin.ts", { NEXT_PUBLIC_STORE_ORIGIN: "https://new.example.test" }).STORE_ORIGIN, "https://new.example.test");
});

test("rejects invalid origins rather than silently publishing inconsistent canonicals", () => {
  for (const value of ["", "http://plain.example.test", "https://user:pass@example.test", "https://store.example.test/products", "https://store.example.test/?q=1", "https://store.example.test/#test", "javascript:alert(1)"]) {
    assert.throws(() => resolveStoreOrigin(value), value);
  }
});

test("Vercel accepts only validated IP on its own runtime", () => {
  assert.equal(getTrustedClientIp(headers({ "x-vercel-forwarded-for": "198.51.100.11" }), vercel), "198.51.100.11");
  assert.equal(getTrustedClientIp(headers({ "x-vercel-forwarded-for": "2001:db8::2" }), vercel), "2001:db8::2");
  assert.equal(getTrustedClientIp(headers({ "x-vercel-forwarded-for": "198.51.100.11, 198.51.100.12" }), vercel), null);
  assert.equal(getTrustedClientIp(headers({ "x-vercel-forwarded-for": "unknown" }), vercel), null);
  assert.equal(getTrustedClientIp(headers({ "x-vercel-forwarded-for": "198.51.100.11" }), { TRUSTED_IP_PROVIDER: "vercel" }), null);
});

test("Netlify reads only native context, never request headers", () => {
  const request = headers({
    "x-vercel-forwarded-for": "198.51.100.11",
    "x-nf-client-connection-ip": "198.51.100.12",
    "x-forwarded-for": "198.51.100.13",
  });
  assert.equal(getTrustedClientIp(request, netlify, () => "203.0.113.42"), "203.0.113.42");
  assert.equal(getTrustedClientIp(request, netlify, () => "2001:db8::42"), "2001:db8::42");
  assert.equal(getTrustedClientIp(request, netlify, () => "bad"), null);
  assert.equal(getTrustedClientIp(request, netlify, () => undefined), null);
  assert.equal(getTrustedClientIp(request, netlify, () => { throw new Error("No context"); }), null);
  // Actual package getContext must fail safely when there is no active request.
  assert.equal(getTrustedClientIp(request, netlify), null);
  assert.equal(getTrustedClientIp(request, {}, () => "203.0.113.42"), null);
  assert.equal(getTrustedClientIp(request, { ...netlify, VERCEL: "1" }, () => "203.0.113.42"), null);
  assert.equal(getTrustedClientIp(request, { TRUSTED_IP_PROVIDER: "other", VERCEL: "1" }), null);
});

test("forwarding header fallback prohibited across all four consumers", () => {
  const paths = ["app/api/orders/route.ts", "app/api/orders/track/route.ts", "app/api/customers/register/route.ts", "app/api/reviews/route.ts"];
  for (const path of paths) {
    const source = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
    assert.match(source, /getTrustedClientIp\(request\)/, path);
    assert.doesNotMatch(source, /x-(vercel-forwarded-for|forwarded-for|nf-client-connection-ip)/, path);
  }
});

test("all eight URL-bearing surfaces use the same canonical source", () => {
  const paths = [
    "app/layout.tsx", "app/components/StoreStructuredData.tsx",
    "app/components/WebsiteQRCode.tsx", "app/product/[id]/page.tsx",
    "app/sitemap.ts", "app/robots.ts", "app/api/google-shopping-feed/route.ts",
    "app/api/reviews/route.ts",
  ];
  for (const path of paths) {
    const source = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
    assert.match(source, /STORE_ORIGIN/, path);
    assert.doesNotMatch(source, /ultimate-collections-store\.vercel\.app/, path);
  }
});

test("tracking endpoint fails closed before rate-limit DB writes if connection identity is untrusted", async () => {
  let calls = 0;
  const route = load("app/api/orders/track/route.ts", { NEXTAUTH_SECRET: "test-only-secret" }, {
    "next/server": { NextResponse: Response },
    "@/src/lib/db": { query: () => { calls++; throw new Error("Unexpected DB call"); }},
    "@/src/lib/trustedClientIp": { getTrustedClientIp: (request) => getTrustedClientIp(request, {}, () => undefined) },
  });
  const request = new Request("https://fixture.invalid/api/orders/track", {
    method: "POST", headers: { "x-forwarded-for": "198.51.100.1" }, body: "{}",
  });
  assert.equal((await route.POST(request)).status, 503);
  assert.equal(calls, 0);
});

test("tracking endpoint continues to enforce existing rate limit on verified Netlify context", async () => {
  let calls = 0;
  const route = load("app/api/orders/track/route.ts", { NEXTAUTH_SECRET: "test-only-secret" }, {
    "next/server": { NextResponse: Response },
    "@/src/lib/db": { query: (sql, params) => {
      calls++;
      assert.match(sql, /order_tracking_rate_limits/);
      assert.match(params[0], /^[a-f0-9]{64}$/);
      return { rows: [{ attempt_count: 6 }] };
    }},
    "@/src/lib/trustedClientIp": { getTrustedClientIp: (request) => getTrustedClientIp(request, netlify, () => "203.0.113.42") },
  });
  const request = new Request("https://fixture.invalid/api/orders/track", { method: "POST", body: "{}" });
  const response = await route.POST(request);
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "3600");
  assert.equal(calls, 1);
});

test("Shopping feed and robots output use configured canonical origin with fixture products", async () => {
  const store = { STORE_ORIGIN: "https://new.example.test", STORE_INDEXABLE: true };
  const fixture = { id: 901, name: "Synthetic Fixture", image: "/products/fixture.jpg",
    description: "Synthetic fixture only", price: 125, category: "Jewellery", stockQuantity: 2 };
  const feed = load("app/api/google-shopping-feed/route.ts", {}, {
    "@/src/lib/storeOrigin": store,
    "@/src/lib/getProducts": { getProducts: async () => [fixture], isGeneratedProductCopy: () => false },
  });
  const response = await feed.GET();
  assert.equal(response.status, 200);
  const xml = await response.text();
  assert.match(xml, /<g:link>https:\/\/new\.example\.test\/product\/901<\/g:link>/);
  assert.match(xml, /<g:image_link>https:\/\/new\.example\.test\/products\/fixture\.jpg<\/g:image_link>/);
  assert.match(xml, /<g:price>125\.00 INR<\/g:price>/);
  const robots = load("app/robots.ts", {}, { "@/src/lib/storeOrigin": store }).default();
  assert.equal(robots.host, store.STORE_ORIGIN);
  assert.equal(robots.sitemap, store.STORE_ORIGIN + "/sitemap.xml");
});

test("customer checkout fails closed before writes when there is no trusted provider", async () => {
  let calls = 0;
  const route = load("app/api/orders/route.ts", { NEXTAUTH_SECRET: "test-only-secret" }, {
    "next/server": { NextResponse: Response },
    "@/src/lib/db": {
      query: (sql) => {
        calls++;
        assert.match(sql, /SELECT order_reference, total_amount/);
        return { rows: [] };
      },
      withTransaction: () => { throw new Error("Unexpected transaction"); },
    },
    "@/src/lib/trustedClientIp": { getTrustedClientIp: request => getTrustedClientIp(request, {}) },
    "@/src/lib/shipping": {},
    "@/src/lib/diwaliOffer": {},
    "@/src/lib/validateOrderInput": {
      validateOrderInput: () => ({ submissionKey: "11111111-1111-4111-8111-111111111111", quantities: new Map([[901, 1]]) }),
      OrderValidationError: Error,
    },
  });
  const req = new Request("https://fixture.invalid/api/orders", { method: "POST", body: "{}" });
  assert.equal((await route.POST(req)).status, 503);
  assert.equal(calls, 1); // existing idempotency lookup, no writes/transaction
});

test("Netlify trial indexing is off and existing Vercel default remains indexable", async () => {
  assert.equal(load("src/lib/storeOrigin.ts", {}).STORE_INDEXABLE, true);
  assert.equal(load("src/lib/storeOrigin.ts", { NEXT_PUBLIC_STORE_INDEXING_ENABLED: "false" }).STORE_INDEXABLE, false);
  assert.equal(load("src/lib/storeOrigin.ts", { NEXT_PUBLIC_STORE_INDEXING_ENABLED: "true" }).STORE_INDEXABLE, true);
  assert.equal(load("src/lib/storeOrigin.ts", { NEXT_PUBLIC_STORE_INDEXING_ENABLED: "typo" }).STORE_INDEXABLE, false);
  const robots = load("app/robots.ts", {}, { "@/src/lib/storeOrigin": { STORE_ORIGIN: "https://fixture.invalid", STORE_INDEXABLE: false } }).default();
  assert.deepEqual(robots, { rules: { userAgent: "*", disallow: "/" } });
  assert.equal(existsSync(new URL("../public/robots.txt", import.meta.url)), false,
    "a static robots file shadows the generated host-aware route");
  const existing = load("src/lib/storeOrigin.ts", {});
  const productionRobots = load("app/robots.ts", {}, { "@/src/lib/storeOrigin": existing }).default();
  assert.equal(productionRobots.host, "https://ultimate-collections-store.vercel.app");
  assert.equal(productionRobots.sitemap, "https://ultimate-collections-store.vercel.app/sitemap.xml");
  assert.equal(productionRobots.rules.allow, "/");

  const netlify = readFileSync(new URL("../netlify.toml", import.meta.url), "utf8");
  assert.match(netlify, /NEXT_PUBLIC_STORE_INDEXING_ENABLED = "false"/);
  const trialHeaders = await load("next.config.ts", { NEXT_PUBLIC_STORE_INDEXING_ENABLED: "false" }).default.headers();
  assert.deepEqual(trialHeaders, [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }]);
  assert.deepEqual(await load("next.config.ts", {}).default.headers(), []);
  const routes = ["app/layout.tsx", "app/product/[id]/page.tsx", "app/jewellery/page.tsx", "app/cart/page.tsx", "app/checkout/layout.tsx"];
  for (const route of routes) {
    const source = readFileSync(new URL(`../${route}`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /index: true|follow: true/, route);
    assert.match(source, /STORE_INDEXABLE/, route);
  }
});
