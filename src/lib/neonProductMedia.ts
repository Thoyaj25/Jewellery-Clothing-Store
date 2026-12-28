// Server-only: never imported by a client component.
import { createHash, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { getContext } from "@netlify/functions";
import { S3Client, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { NEON_MEDIA_FILENAME, NEON_MEDIA_PREFIX } from "./neonProductMediaPath";

const MAX_BYTES = 4 * 1024 * 1024;
type Mode = "staging" | "production";
type Operation = "read" | "write";
type Environment = Record<string, string | undefined>;
export type NativeIdentity = {
  account?: { id?: string }; site?: { id?: string }; deploy?: { context?: string; published?: boolean };
  user?: { id?: string; expiresAt?: Date }; ip?: string;
};
export type MediaConfig = {
  mode: Mode; endpoint: string; region: string; bucket: string;
  credentials: { accessKeyId: string; secretAccessKey: string };
};
export class MediaInputError extends Error {}
export class MediaUnavailableError extends Error {}
export class MediaNotFoundError extends Error {}
const deny = (): never => { throw new MediaUnavailableError("Media storage unavailable"); };
const endpointPattern = /^br-[a-z0-9-]+\.storage\.c-[0-9]+\.(us-east-1|us-east-2|eu-central-1|ap-southeast-1)\.aws\.neon\.tech$/;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const accountId = /^[a-f0-9]{24}$/i;

function exactHttpsOrigin(input: string | undefined): URL {
  if (!input) return deny();
  let url: URL;
  try { url = new URL(input); } catch { return deny(); }
  if (url.origin !== input || url.protocol !== "https:" || url.port || url.username || url.password) return deny();
  return url;
}

export function resolveMediaConfig(request: Pick<Request, "url" | "headers">, operation: Operation,
  env: Environment = process.env, native: () => NativeIdentity = getContext, now = Date.now()): MediaConfig {
  if (env.UC_PRODUCT_UPLOAD_PROVIDER !== "neon" || env.TRUSTED_IP_PROVIDER !== "netlify" || env.VERCEL === "1") return deny();
  const mode = env.UC_NEON_MEDIA_MODE;
  if (mode !== "staging" && mode !== "production") return deny();
  // Strictly separate each environment's key lookup, with no generic AWS fallback.
  const prefix = mode === "staging" ? "UC_NEON_STAGE_" : "UC_NEON_PROD_";
  const disabledPrefix = mode === "staging" ? "UC_NEON_PROD_" : "UC_NEON_STAGE_";
  if (Object.keys(env).some(k => k.startsWith(disabledPrefix) && !!env[k])) return deny();
  if (env[prefix + (operation === "write" ? "WRITE_ENABLED" : "READ_ENABLED")] !== "true") return deny();
  if (mode === "staging" ? env.UC_MEDIA_STAGING_TEST !== "true" : env.UC_MEDIA_STAGING_TEST !== "false") return deny();
  // Never confuse the unpublished private staging site with an approved production site.
  const origin = exactHttpsOrigin(env[prefix + "ORIGIN"]);
  if (mode === "staging" && (!/^uc[a-z0-9-]+--[a-z0-9-]+\.netlify\.app$/.test(origin.hostname) ||
    origin.hostname.split(".")[0].length > 63)) return deny();
  let requested: URL;
  try { requested = new URL(request.url); } catch { return deny(); }
  if (requested.origin !== origin.origin || requested.username || requested.password) return deny();
  if (operation === "write" && request.headers.get("origin") !== origin.origin) return deny();

  const expectedAccount = env[prefix + "ACCOUNT_ID"];
  const expectedSite = env[prefix + "SITE_ID"];
  if (!expectedAccount || !accountId.test(expectedAccount) || !expectedSite || !uuid.test(expectedSite)) return deny();
  let context: NativeIdentity;
  try { context = native(); } catch { return deny(); }
  if (context.account?.id !== expectedAccount || context.site?.id !== expectedSite ||
      !context.ip || !isIP(context.ip)) return deny();
  if (mode === "staging") {
    const expiry = context.user?.expiresAt;
    const expectedOwner = env[prefix + "OWNER_ID"];
    if (!expectedOwner || !accountId.test(expectedOwner) || context.user?.id !== expectedOwner ||
        !(expiry instanceof Date) || !Number.isFinite(expiry.getTime()) || expiry.getTime() <= now ||
        context.deploy?.context !== "branch-deploy" || context.deploy.published !== false) return deny();
  } else if (context.deploy?.context !== "production" || context.deploy.published !== true) return deny();

  const endpoint = exactHttpsOrigin(env[prefix + "ENDPOINT"]);
  const match = endpointPattern.exec(endpoint.hostname);
  const region = env[prefix + "REGION"];
  const bucket = env[prefix + "BUCKET"];
  // Pin an independently supplied exact endpoint and bucket to the matching environment.
  if (!match || !region || match[1] !== region || env[prefix + "EXPECTED_HOST"] !== endpoint.hostname ||
      !bucket || !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket) ||
      !bucket.startsWith(mode === "staging" ? "uc-stage-" : "uc-prod-")) return deny();
  const accessKeyId = env[prefix + (operation === "write" ? "WRITE_ACCESS_KEY_ID" : "READ_ACCESS_KEY_ID")];
  const secretAccessKey = env[prefix + (operation === "write" ? "WRITE_SECRET_ACCESS_KEY" : "READ_SECRET_ACCESS_KEY")];
  if (!accessKeyId || !secretAccessKey) return deny();
  return { mode, endpoint: endpoint.origin, region, bucket, credentials: { accessKeyId, secretAccessKey } };
}

const extensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" } as const;
type MediaMime = keyof typeof extensions;
function validImage(bytes: Buffer, mime: string): mime is MediaMime {
  if (!Object.hasOwn(extensions, mime) || !bytes.length || bytes.length > MAX_BYTES) return false;
  switch (mime) {
    case "image/jpeg": return bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 &&
      bytes[2] === 0xff && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
    case "image/png": return bytes.length >= 24 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) &&
      bytes.subarray(12,16).toString("ascii") === "IHDR" && bytes.subarray(bytes.length-8,bytes.length-4).toString("ascii") === "IEND";
    case "image/webp": return bytes.length >= 16 && bytes.toString("ascii",0,4) === "RIFF" &&
      bytes.readUInt32LE(4) === bytes.length - 8 && bytes.toString("ascii",8,12) === "WEBP" &&
      ["VP8 ", "VP8L", "VP8X"].includes(bytes.toString("ascii",12,16));
    case "image/gif": return bytes.length >= 14 && ["GIF87a","GIF89a"].includes(bytes.toString("ascii",0,6)) && bytes.at(-1) === 0x3b;
    default: return false;
  }
}
const hash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const key = (filename: string) => "products/" + filename;
const cache = (mode: Mode) => mode === "staging" ? "private, no-store" : "public, max-age=31536000, immutable";
function client(config: MediaConfig) {
  return new S3Client({ endpoint: config.endpoint, region: config.region, forcePathStyle: true,
    credentials: config.credentials, maxAttempts: 1, followRegionRedirects: false,
    requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED" });
}

export async function uploadNeonProductMedia(request: Pick<Request, "url" | "headers">, file: File): Promise<string> {
  const config = resolveMediaConfig(request, "write");
  if (!file.size || file.size > MAX_BYTES) throw new MediaInputError("Image must be 4 MiB or smaller.");
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length !== file.size || !validImage(bytes, file.type)) throw new MediaInputError("Unsupported or invalid image data.");
  const digest = hash(bytes);
  const filename = randomUUID() + "-" + digest + "." + extensions[file.type];
  const s3 = client(config);
  try {
    await s3.send(new PutObjectCommand({ Bucket: config.bucket, Key: key(filename), Body: bytes,
      ContentLength: bytes.length, ContentType: file.type, CacheControl: cache(config.mode),
      Metadata: { sha256: digest }, IfNoneMatch: "*" }), { abortSignal: AbortSignal.timeout(10000) });
    return NEON_MEDIA_PREFIX + filename;
  } catch { return deny(); } finally { s3.destroy(); }
}

export async function readNeonProductMedia(request: Pick<Request, "url" | "headers">, filename: string) {
  if (!NEON_MEDIA_FILENAME.test(filename)) throw new MediaNotFoundError("Image not found");
  const config = resolveMediaConfig(request, "read");
  const digest = filename.slice(37, 101);
  const s3 = client(config);
  try {
    const object = await s3.send(new GetObjectCommand({ Bucket: config.bucket, Key: key(filename) }),
      { abortSignal: AbortSignal.timeout(10000) });
    if (!object.Body || !object.ContentLength || object.ContentLength > MAX_BYTES ||
        object.Metadata?.sha256 !== digest || !object.ContentType) return deny();
    const bytes = Buffer.from(await object.Body.transformToByteArray());
    if (bytes.length !== object.ContentLength || !validImage(bytes, object.ContentType) ||
        !filename.endsWith("." + extensions[object.ContentType]) || hash(bytes) !== digest) return deny();
    return { bytes, mime: object.ContentType, cacheControl: cache(config.mode), staging: config.mode === "staging" };
  } catch (error) {
    if (error && typeof error === "object" && "name" in error &&
      (error.name === "NoSuchKey" || error.name === "NotFound")) throw new MediaNotFoundError("Image not found");
    return deny();
  } finally { s3.destroy(); }
}
