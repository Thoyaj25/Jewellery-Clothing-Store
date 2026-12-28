// Match the storefront's canonical-origin configuration and preserve its
// existing Vercel default when the migration has not been approved.
const EXISTING_STORE_ORIGIN = "https://ultimate-collections-store.vercel.app";

export function resolveMaintenanceOrigin(configured = process.env.NEXT_PUBLIC_STORE_ORIGIN) {
  if (configured === undefined) return EXISTING_STORE_ORIGIN;
  let url;
  try {
    url = new URL(configured);
  } catch {
    throw new Error("NEXT_PUBLIC_STORE_ORIGIN must be an HTTPS origin without a path, query, or credentials");
  }
  if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("NEXT_PUBLIC_STORE_ORIGIN must be an HTTPS origin without a path, query, or credentials");
  }
  return url.origin;
}
