// The model is already available in memory for the current session. Persistent
// storage is an optimization, not a prerequisite for finding similar products.
type BrowserModelCache = Pick<Cache, "match" | "put" | "delete">;
type EstimateStorage = () => Promise<StorageEstimate>;

export function createQuotaAwareVisualSearchCache(
  cache: BrowserModelCache,
  estimateStorage?: EstimateStorage,
) {
  let writesExhausted = false;

  return {
    match: (request: string) => cache.match(request),
    delete: (request: string) => cache.delete(request),
    async put(request: string, response: Response) {
      if (writesExhausted) return;

      const bytes = Number(response.headers.get("content-length") ?? 0);
      if (estimateStorage && bytes > 0) {
        try {
          const { quota, usage } = await estimateStorage();
          if (typeof quota === "number" && typeof usage === "number" && bytes > quota - usage) {
            return;
          }
        } catch {
          // Storage estimates are optional and can fail in restricted browsers.
        }
      }

      try {
        await cache.put(request, response);
      } catch (error) {
        if (typeof error === "object" && error !== null && "name" in error &&
            error.name === "QuotaExceededError") {
          // Do not keep retrying failed writes. Existing cached files are still
          // readable and the already-downloaded model remains usable.
          writesExhausted = true;
          return;
        }
        throw error;
      }
    },
  };
}
