import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import ts from "typescript";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
function load(path, env = {}, mocks = {}) {
  const { outputText } = ts.transpileModule(read(path), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } });
  const module = { exports: {} };
  new Function("module", "exports", "require", "process", outputText)(module, module.exports, name => {
    assert.ok(Object.hasOwn(mocks, name), "Unexpected network or import: " + name);
    return mocks[name];
  }, { env });
  return module.exports;
}

const origin = "https://ucstage-123--fixture-store.netlify.app";
const endpoint = "https://br-synthetic-stage.storage.c-18.us-east-1.aws.neon.tech";
const account = "a".repeat(24), owner = "b".repeat(24), site = "12345678-1234-1234-1234-123456789012";
const stage = {
  TRUSTED_IP_PROVIDER: "netlify", UC_PRODUCT_UPLOAD_PROVIDER: "neon", UC_NEON_MEDIA_MODE: "staging", UC_MEDIA_STAGING_TEST: "true",
  UC_NEON_STAGE_READ_ENABLED: "true", UC_NEON_STAGE_WRITE_ENABLED: "true", UC_NEON_STAGE_ORIGIN: origin,
  UC_NEON_STAGE_ACCOUNT_ID: account, UC_NEON_STAGE_SITE_ID: site, UC_NEON_STAGE_OWNER_ID: owner,
  UC_NEON_STAGE_ENDPOINT: endpoint, UC_NEON_STAGE_EXPECTED_HOST: new URL(endpoint).hostname, UC_NEON_STAGE_REGION: "us-east-1",
  UC_NEON_STAGE_BUCKET: "uc-stage-fixture", UC_NEON_STAGE_READ_ACCESS_KEY_ID: "synthetic-read",
  UC_NEON_STAGE_READ_SECRET_ACCESS_KEY: "synthetic-read-secret", UC_NEON_STAGE_WRITE_ACCESS_KEY_ID: "synthetic-write",
  UC_NEON_STAGE_WRITE_SECRET_ACCESS_KEY: "synthetic-write-secret",
};
const context = () => ({ account: { id: account }, site: { id: site }, user: { id: owner, expiresAt: new Date(Date.now()+60000) }, deploy: { context:"branch-deploy", published: false }, ip:"203.0.113.1" });
const req = (host = origin, header = origin) => new Request(host + "/api/admin/upload", { headers: { origin: header } });
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==","base64");
const bytesHash = createHash("sha256").update(png).digest("hex");
const path = load("src/lib/neonProductMediaPath.ts");
function harness(env = stage, native = context, objectPatch = {}) {
 const sent = [], clients = [];
 const objects = new Map();
 class PutObjectCommand { constructor(input) {this.input = input;} }
 class GetObjectCommand { constructor(input) {this.input = input;} }
 class S3Client {
   constructor(cfg) {clients.push(cfg);}
   async send(command, opts) {
     assert.ok(opts.abortSignal instanceof AbortSignal);
     sent.push(command);
     if (command instanceof PutObjectCommand) {
       assert.equal(command.input.IfNoneMatch,"*");
       if (objects.has(command.input.Key)) throw new Error("existing");
       objects.set(command.input.Key, command.input); return {};
     }
     const found = objects.get(command.input.Key);
     if (!found) throw Object.assign(new Error("synthetic not found"), {name:"NoSuchKey"});
     return {ContentLength:found.ContentLength, ContentType:found.ContentType, Metadata:found.Metadata,
       Body:{transformToByteArray: async()=>found.Body}, ...objectPatch};
   }
   destroy() {}
 }
 const media = load("src/lib/neonProductMedia.ts", env, {
   "node:crypto":{createHash,randomUUID}, "node:net":{isIP}, "@netlify/functions":{getContext:native},
   "@aws-sdk/client-s3":{S3Client,PutObjectCommand,GetObjectCommand}, "./neonProductMediaPath":path
 });
 return {media, sent, clients, objects};
}

test("exact staging origin/native identity/account/site/SSO/date/IP/deploy gates and no network on mismatch", () => {
 const nativeCases = [
  ()=>({ ...context(), account:{id:"c".repeat(24)}}),
  ()=>({ ...context(), site:{id:"not-the-site"}}),
  ()=>({ ...context(), user:undefined }),
  ()=>({ ...context(), user:{id:owner,expiresAt:new Date(0)}}),
  ()=>({ ...context(), user:{id:"c".repeat(24),expiresAt:new Date(Date.now()+60000)}}),
  ()=>({ ...context(), ip:"bad" }),
  ()=>({ ...context(), deploy:{context:"production",published:true} }),
  ()=>({ ...context(), deploy:{context:"branch-deploy",published:true} }),
  ()=>{throw Error("No context")},
 ];
 for (const native of nativeCases) {
   const h=harness(stage,native);
   assert.throws(()=>h.media.resolveMediaConfig(req(),"write"), h.media.MediaUnavailableError);
   assert.equal(h.sent.length,0); assert.equal(h.clients.length,0);
 }
 for (const r of [req("https://evil.invalid"),req(origin,"https://evil.invalid"),req(origin,"null")]) {
   const h=harness(); assert.throws(()=>h.media.resolveMediaConfig(r,"write")); assert.equal(h.clients.length,0);
 }
});

test("explicit mode, flag and exact HTTPS endpoint/region/host/bucket gate fail closed", () => {
 const invalid = [
  {TRUSTED_IP_PROVIDER:"vercel"}, {VERCEL:"1"}, {UC_NEON_MEDIA_MODE:"wrong"}, {UC_MEDIA_STAGING_TEST:"false"},
  {UC_NEON_STAGE_ENDPOINT:"https://attacker.invalid"}, {UC_NEON_STAGE_ENDPOINT:endpoint+"/bucket"},
  {UC_NEON_STAGE_ENDPOINT:endpoint+":444"}, {UC_NEON_STAGE_ENDPOINT:endpoint+"?x=1"},
  {UC_NEON_STAGE_ENDPOINT:"https://user:pw@"+new URL(endpoint).hostname}, {UC_NEON_STAGE_REGION:"us-east-2"},
  {UC_NEON_STAGE_EXPECTED_HOST:"br-other.storage.c-18.us-east-1.aws.neon.tech"}, {UC_NEON_STAGE_BUCKET:"uc-prod-fixture"},
  {UC_NEON_STAGE_WRITE_ENABLED:"false"}, {UC_NEON_STAGE_WRITE_ACCESS_KEY_ID:undefined}, {UC_NEON_PROD_READ_ENABLED:"true"},
  {UC_NEON_STAGE_ORIGIN:"http://fixture.invalid"},{UC_NEON_STAGE_ORIGIN:"https://"+ "a".repeat(64)+"--fixture.netlify.app"},
 ];
 for(const delta of invalid) {const h=harness({...stage,...delta}); assert.throws(()=>h.media.resolveMediaConfig(req(),"write"),h.media.MediaUnavailableError); assert.equal(h.clients.length,0);}
});

test("upload uses path-style exact endpoint, write-only credential, conditional immutable UUID and content hash; read independently verifies bytes", async () => {
 const h=harness();
 const url=await h.media.uploadNeonProductMedia(req(),new File([png],"untrusted-name.png",{type:"image/png"}));
 assert.equal(path.isNeonProductMediaPath(url),true);
 assert.match(url,new RegExp(bytesHash+"\\.png$"));
 assert.equal(h.clients[0].forcePathStyle,true); assert.equal(h.clients[0].endpoint,endpoint);
 assert.equal(h.clients[0].credentials.accessKeyId,"synthetic-write"); assert.equal(h.clients[0].maxAttempts,1);
 assert.equal(h.clients[0].followRegionRedirects,false);
 const put=h.sent[0].input;
 assert.equal(put.Bucket,"uc-stage-fixture"); assert.match(put.Key,/^products\/[a-f0-9-]+\.png$/);
 assert.equal(put.ContentType,"image/png"); assert.equal(put.ContentLength,png.length);
 assert.equal(put.Metadata.sha256,bytesHash); assert.equal(put.CacheControl,"private, no-store");
 const image=await h.media.readNeonProductMedia(req(),url.slice(path.NEON_MEDIA_PREFIX.length));
 assert.deepEqual(image.bytes,png); assert.equal(image.cacheControl,"private, no-store");
 assert.equal(h.clients[1].credentials.accessKeyId,"synthetic-read");
 const second=await h.media.uploadNeonProductMedia(req(),new File([png],"same.png",{type:"image/png"}));
 assert.notEqual(second,url);
});

test("MIME, magic, zero and oversized uploads never instantiate storage", async () => {
 for(const f of [
  new File([png],"bad.svg",{type:"image/svg+xml"}),new File([png],"bad.jpg",{type:"image/jpeg"}),
  new File(["not PNG"],"bad.png",{type:"image/png"}),new File([],"empty.png",{type:"image/png"}),
  new File([Buffer.alloc(4*1024*1024+1)],"large.png",{type:"image/png"}),
 ]) {
  const h=harness(); await assert.rejects(h.media.uploadNeonProductMedia(req(),f),h.media.MediaInputError);
  assert.equal(h.clients.length,0);assert.equal(h.sent.length,0);
 }
});

test("read disabled independently and write disabled independently; no generic credential fallback",()=>{
 const h=harness({...stage,UC_NEON_STAGE_WRITE_ENABLED:"false"});
 assert.equal(h.media.resolveMediaConfig(req(),"read").credentials.accessKeyId,"synthetic-read");
 assert.throws(()=>h.media.resolveMediaConfig(req(),"write"));
 const r=harness({...stage,UC_NEON_STAGE_READ_ENABLED:"false", AWS_ACCESS_KEY_ID:"fixture", AWS_SECRET_ACCESS_KEY:"fixture"});
 assert.throws(()=>r.media.resolveMediaConfig(req(),"read"));assert.equal(r.media.resolveMediaConfig(req(),"write").credentials.accessKeyId,"synthetic-write");
});

test("read rejects malformed traversal/key and corrupt metadata, MIME, length, hash", async()=>{
 for(const name of ["../../x.png","x.png","%2Fabc","a".repeat(100)]) {
   const h=harness(); await assert.rejects(h.media.readNeonProductMedia(req(),name),h.media.MediaNotFoundError);
   assert.equal(h.clients.length,0);assert.equal(h.sent.length,0);
 }
 for(const patch of [{ContentLength:4*1024*1024+1},{Metadata:{sha256:"incorrect"}},{ContentType:"image/svg+xml"},{Body:{transformToByteArray:async()=>Buffer.from("malicious")}}]) {
   const h=harness(stage,context,patch);const url=await h.media.uploadNeonProductMedia(req(),new File([png],"fixture.png",{type:"image/png"}));
   await assert.rejects(h.media.readNeonProductMedia(req(),url.slice(path.NEON_MEDIA_PREFIX.length)),h.media.MediaUnavailableError);
 }
 const h=harness(); await assert.rejects(h.media.readNeonProductMedia(req(),randomUUID()+"-"+bytesHash+".png"),h.media.MediaNotFoundError);
});

test("approved future production configuration requires separate variables and published exact production context",()=>{
 const prod=Object.fromEntries(Object.entries(stage).map(([k,v])=>[k.replace("UC_NEON_STAGE_","UC_NEON_PROD_"),v]));
 const prodOrigin="https://fixture-production.netlify.app";
 Object.assign(prod,{UC_NEON_MEDIA_MODE:"production",UC_MEDIA_STAGING_TEST:"false",UC_NEON_PROD_ORIGIN:prodOrigin,UC_NEON_PROD_BUCKET:"uc-prod-fixture"});
 delete prod.UC_NEON_PROD_OWNER_ID;
 const native=()=>({...context(),user:undefined,deploy:{context:"production",published:true}});
 const h=harness(prod,native); assert.equal(h.media.resolveMediaConfig(req(prodOrigin,prodOrigin),"read").mode,"production");
 assert.throws(()=>h.media.resolveMediaConfig(req(),"read"));
 const wrong=harness(prod,context); assert.throws(()=>wrong.media.resolveMediaConfig(req(prodOrigin,prodOrigin),"read"));
});

test("entry point authenticates first, explicitly selects backend, and route exposes only GET",()=>{
 const upload=read("app/api/admin/upload/route.ts");
 assert.ok(upload.indexOf("await requireAdmin()")<upload.indexOf("await req.formData()"));
 assert.ok(upload.indexOf("await requireAdmin()")<upload.indexOf("uploadNeonProductMedia"));
 assert.match(upload,/UC_MEDIA_STAGING_TEST === "true" \|\| process.env.UC_PRODUCT_UPLOAD_PROVIDER/);
 const route=read("app/api/product-media/[filename]/route.ts");
 assert.match(route,/export async function GET/);
 assert.doesNotMatch(route,/export async function (POST|PUT|DELETE|PATCH)/);
 assert.match(route,/nosniff/);
 assert.match(route,/no-store/);
});

test("actual admin route entry and same-origin GET return guarded PNG, deny unauthorized request before body parse", async()=>{
 const h=harness();
 let cloudWrites=0, parsed=0;
 const route = (env, allowed) => load("app/api/admin/upload/route.ts",env,{
   "next/server": {NextResponse:Response},
   "@/src/lib/uploadLimits": {serverImageUploadLimit:()=>({maxBytes:4*1024*1024,message:"Too large"})},
   "@/src/lib/requireAdmin":{requireAdmin:async()=>allowed?{ok:true}:{ok:false,response:new Response(null,{status:401})}},
   cloudinary:{v2:{config(){},uploader:{upload_stream(){cloudWrites++;throw Error("Forbidden fallback");}}}},
   "@/src/lib/neonProductMedia":h.media,
 });
 const request = file => ({ url:origin+"/api/admin/upload",headers:new Headers({origin}),formData:async()=>{parsed++;return {get:()=>file};} });
 const sample=new File([png],"synthetic.png",{type:"image/png"});
 assert.equal((await route(stage,false).POST(request(sample))).status,401);
 assert.equal(parsed,0);
 assert.equal((await route({...stage,UC_PRODUCT_UPLOAD_PROVIDER:undefined},true).POST(request(sample))).status,503);
 assert.equal(cloudWrites,0);assert.equal(h.sent.length,0);
 const rejected=await route(stage,true).POST(request(new File(["bad"],"bad.png",{type:"image/png"})));
 assert.equal(rejected.status,400); assert.equal(h.sent.length,0);
 const response=await route(stage,true).POST(request(sample));
 assert.equal(response.status,200);
 const result=await response.json();assert.equal(result.success,true);assert.equal(path.isNeonProductMediaPath(result.url),true);
 const filename=result.url.slice(path.NEON_MEDIA_PREFIX.length);
 const get=load("app/api/product-media/[filename]/route.ts",stage,{"@/src/lib/neonProductMedia":h.media});
 const image=await get.GET(new Request(origin+result.url),{params:Promise.resolve({filename})});
 assert.equal(image.status,200); assert.equal(image.headers.get("content-type"),"image/png");
 assert.equal(image.headers.get("cache-control"),"private, no-store");
 assert.equal(image.headers.get("x-content-type-options"),"nosniff");
 assert.equal(image.headers.get("x-robots-tag"),"noindex, nofollow");
 assert.deepEqual(Buffer.from(await image.arrayBuffer()),png);
 const traversal=await get.GET(new Request(origin+result.url),{params:Promise.resolve({filename:"../bad"})});
 assert.equal(traversal.status,404);assert.equal(traversal.headers.get("cache-control"),"no-store");
 assert.equal(cloudWrites,0);
});
