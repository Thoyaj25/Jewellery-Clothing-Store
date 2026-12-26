// Keep links and metadata aligned across hosts. This value is public, and must
// be supplied at build time when the owner approves a new canonical domain.
const EXISTING_STORE_ORIGIN = "https://ultimate-collections-store.vercel.app";

export function resolveStoreOrigin(configured?: string): string {
  if (configured === undefined) return EXISTING_STORE_ORIGIN;

  const url = new URL(configured);
  if (
    url.protocol !== "https:" ||
    url.username || url.password ||
    url.pathname !== "/" || url.search || url.hash
  ) {
    throw new Error("NEXT_PUBLIC_STORE_ORIGIN must be an HTTPS origin without a path, query, or credentials");
  }
  return url.origin;
}

export const STORE_ORIGIN = resolveStoreOrigin(process.env.NEXT_PUBLIC_STORE_ORIGIN);

// Netlify trial builds default to noindex; the existing Vercel default is
// unchanged. Indexing must be explicitly enabled at the approved cutover.
export const STORE_INDEXABLE = process.env.NEXT_PUBLIC_STORE_INDEXING_ENABLED === undefined || process.env.NEXT_PUBLIC_STORE_INDEXING_ENABLED === "true";
