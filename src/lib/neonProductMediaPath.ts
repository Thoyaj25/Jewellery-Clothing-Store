// Immutable, same-origin paths only. No provider endpoint or credential is exposed.
export const NEON_MEDIA_FILENAME = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}-[a-f0-9]{64}\.(?:jpg|png|webp|gif)$/;
export const NEON_MEDIA_PREFIX = "/api/product-media/";
export function isNeonProductMediaPath(value: unknown): boolean {
  return typeof value === "string" && value.startsWith(NEON_MEDIA_PREFIX) &&
    NEON_MEDIA_FILENAME.test(value.slice(NEON_MEDIA_PREFIX.length));
}
