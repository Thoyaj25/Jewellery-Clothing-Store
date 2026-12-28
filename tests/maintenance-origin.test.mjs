import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolveMaintenanceOrigin } from "../scripts/store-origin.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("maintenance origin retains exact existing default and validates canonical HTTPS", () => {
  const previous = process.env.NEXT_PUBLIC_STORE_ORIGIN;
  try {
    delete process.env.NEXT_PUBLIC_STORE_ORIGIN;
    assert.equal(resolveMaintenanceOrigin(), "https://ultimate-collections-store.vercel.app");
    process.env.NEXT_PUBLIC_STORE_ORIGIN = "https://migration.invalid/";
    assert.equal(resolveMaintenanceOrigin(), "https://migration.invalid");
    assert.equal(resolveMaintenanceOrigin("https://new.example.invalid"), "https://new.example.invalid");
    for (const invalid of ["", "http://migration.invalid", "https://migration.invalid/catalogue", "https://user:pass@migration.invalid", "https://migration.invalid?x=1", "https://migration.invalid#x", "not-a-url"]) {
      assert.throws(() => resolveMaintenanceOrigin(invalid), /HTTPS origin/);
    }
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_STORE_ORIGIN;
    else process.env.NEXT_PUBLIC_STORE_ORIGIN = previous;
  }
});

test("both maintenance scripts request only selected mocked origin, not original live URL", () => {
  const preloader = "globalThis.fetch=async url=>{if(String(url)!==\"https://migration.invalid/api/products\")throw Error(\"unexpected mocked request\"); console.log(\"MOCK_ORIGIN_PASS\"); return {ok:false,status:503};};";
  const dataUrl = `data:text/javascript,${encodeURIComponent(preloader)}`;
  for (const script of ["scripts/check-ai-search-index.mjs", "scripts/refresh-ai-search-index.mjs"]) {
    assert.doesNotMatch(read(script), /ultimate-collections-store\.vercel\.app/);
    const result = spawnSync(process.execPath, ["--import", dataUrl, script], {
      cwd: new URL("..", import.meta.url), env: { ...process.env, NEXT_PUBLIC_STORE_ORIGIN: "https://migration.invalid" }, encoding: "utf8", timeout: 20000,
    });
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stdout, /MOCK_ORIGIN_PASS/, script);
    assert.match(result.stderr, /HTTP 503/, script);
  }
});

test("review branch deployment guard disables only exact branch", () => {
  const config = JSON.parse(read("vercel.json"));
  assert.deepEqual(config, { $schema: "https://openapi.vercel.sh/vercel.json", git: { deploymentEnabled: { "dot/netlify-migration-20261226": false } } });
});
