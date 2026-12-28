import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
function load(path, env = {}, mocks = {}) {
  const { outputText } = ts.transpileModule(read(path), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  const module = { exports: {} };
  vm.runInNewContext(outputText, {
    module, exports: module.exports, File, Buffer, process: { env, cwd: () => "/synthetic/runtime" },
    console: { error() {}, warn() {} },
    require: (key) => { assert.ok(key in mocks, `Unexpected import ${key}`); return mocks[key]; },
  });
  return module.exports;
}
const response = (body, opts = {}) => ({ body, status: opts.status || 200 });
const NextResponse = { json: response };
const MiB = 1024 * 1024;
const providerEnv = { TRUSTED_IP_PROVIDER: "netlify", NEXT_PUBLIC_UPLOAD_MAX_BYTES: "4194304" };
const req = (size, type = "image/jpeg") => ({ formData: async () => ({ get: () => new File([new Uint8Array(size)], "fixture.jpg", { type }) }) });

test("provider upload limits leave default and Vercel behavior intact", () => {
  const live = load("src/lib/uploadLimits.ts");
  assert.equal(live.clientImageUploadLimit().maxBytes, 5 * MiB);
  assert.equal(live.clientImageUploadLimit("unexpected").maxBytes, 5 * MiB);
  assert.equal(live.serverImageUploadLimit().maxBytes, 10 * MiB);
  assert.equal(live.serverImageUploadLimit({ VERCEL: "1", ...providerEnv }).maxBytes, 10 * MiB);
  assert.equal(live.serverImageUploadLimit({ TRUSTED_IP_PROVIDER: "netlify" }).maxBytes, 4 * MiB);
  assert.equal(live.serverImageUploadLimit({ NEXT_PUBLIC_UPLOAD_MAX_BYTES: "4194304" }).maxBytes, 4 * MiB);
  const stage = load("src/lib/uploadLimits.ts", providerEnv);
  assert.equal(stage.clientImageUploadLimit().maxBytes, 4 * MiB);
  assert.equal(stage.clientImageUploadLimit().message, "Image must be 4 MiB or smaller.");
  assert.equal(stage.serverImageUploadLimit().maxBytes, 4 * MiB);
  assert.match(read("netlify.toml"), /NEXT_PUBLIC_UPLOAD_MAX_BYTES = "4194304"/);
  const client = read("app/admin/components/ProductFormPanel.tsx");
  assert.match(client, /const uploadLimit = clientImageUploadLimit\(\);\s*if \(file.size > uploadLimit.maxBytes\) \{\s*setErrors\(\[uploadLimit.message\]\)/);
  assert.ok(client.indexOf("if (file.size > uploadLimit.maxBytes)") < client.indexOf('fetch("/api/admin/upload"'));
});

function adminRoute(env, allow = true) {
  let uploads = 0; let bytes = 0;
  const cloudinary = { config() {}, uploader: { upload_stream(opts, cb) {
    assert.equal(opts.resource_type, "image"); uploads++;
    return { end(buffer) { bytes = buffer.length; cb(null, { secure_url: "https://fixture.invalid/visual.jpg" }); } };
  } } };
  const route = load("app/api/admin/upload/route.ts", env, {
    "next/server": { NextResponse }, "cloudinary": { v2: cloudinary },
    "@/src/lib/requireAdmin": { requireAdmin: async () => allow ? { ok: true } : { ok: false, response: { status: 401 } } },
    "@/src/lib/uploadLimits": load("src/lib/uploadLimits.ts", env),
  });
  return { ...route, stats: () => ({ uploads, bytes }) };
}

test("Netlify admin upload accepts exactly 4 MiB and rejects 4 MiB + 1 before storage", async () => {
  const route = adminRoute(providerEnv);
  assert.equal((await route.POST(req(4 * MiB))).status, 200);
  assert.deepEqual(route.stats(), { uploads: 1, bytes: 4 * MiB });
  const reject = await route.POST(req(4 * MiB + 1));
  assert.equal(reject.status, 400);
  assert.equal(reject.body.error, "Image must be 4 MiB or smaller.");
  assert.deepEqual(route.stats(), { uploads: 1, bytes: 4 * MiB });
});

test("Netlify admin auth and image MIME checks remain ahead of storage", async () => {
  const noAuth = adminRoute(providerEnv, false);
  const neverParse = { formData() { throw Error("Unauthorized request body must not be parsed"); } };
  assert.equal((await noAuth.POST(neverParse)).status, 401);
  assert.equal(noAuth.stats().uploads, 0);
  const route = adminRoute(providerEnv);
  assert.equal((await route.POST(req(100, "text/plain"))).status, 400);
  assert.equal(route.stats().uploads, 0);
});

test("default/Vercel admin upload retains current application-layer 10 MiB server limit", async () => {
  for (const env of [{}, { VERCEL: "1" }]) {
    const route = adminRoute(env);
    assert.equal((await route.POST(req(10 * MiB))).status, 200);
    assert.equal(route.stats().bytes, 10 * MiB);
    const rejected = await route.POST(req(10 * MiB + 1));
    assert.equal(rejected.status, 400);
    assert.equal(rejected.body.error, "Image must be smaller than 10MB");
    assert.equal(route.stats().uploads, 1);
  }
});

function legacyRoute(env, allow = true) {
  let puts = 0, mkdirs = 0, writes = 0;
  const route = load("app/api/upload/route.ts", env, {
    "next/server": { NextResponse }, "@/src/lib/requireAdmin": { requireAdmin: async () => allow ? { ok: true } : { ok: false, response: { status: 401 } } },
    "@/src/lib/uploadLimits": load("src/lib/uploadLimits.ts", env),
    "@vercel/blob": { put: async () => { puts++; throw Error("mock missing blob configuration"); } },
    "node:fs/promises": { mkdir: async () => { mkdirs++; }, writeFile: async () => { writes++; } },
    "node:path": { join: (...args) => args.join("/") },
  });
  return { ...route, stats: () => ({ puts, mkdirs, writes }) };
}

test("legacy Netlify route fails closed before request parsing or Blob/filesystem access", async () => {
  const request = { formData() { throw Error("Disabled endpoint parsed request body"); } };
  for (const env of [providerEnv, { NEXT_PUBLIC_UPLOAD_MAX_BYTES: "4194304" }]) {
    const route = legacyRoute(env);
    const res = await route.POST(request);
    assert.equal(res.status, 503);
    assert.match(res.body.error, /admin product image upload/);
    assert.deepEqual(route.stats(), { puts: 0, mkdirs: 0, writes: 0 });
  }
  const denied = legacyRoute(providerEnv, false);
  assert.equal((await denied.POST(request)).status, 401);
  assert.deepEqual(denied.stats(), { puts: 0, mkdirs: 0, writes: 0 });
});

test("legacy Vercel path unchanged, fallback simulated in memory only", async () => {
  const route = legacyRoute({ VERCEL: "1" });
  const res = await route.POST(req(100));
  assert.equal(res.status, 200);
  assert.match(res.body.url, /^\/uploads\//);
  assert.deepEqual(route.stats(), { puts: 1, mkdirs: 1, writes: 1 });
});
