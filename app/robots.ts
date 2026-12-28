import { STORE_INDEXABLE, STORE_ORIGIN } from "@/src/lib/storeOrigin";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  if (!STORE_INDEXABLE) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/cart",
        "/checkout",
        "/api/",
      ],
    },
    sitemap: `${STORE_ORIGIN}/sitemap.xml`,
    host: STORE_ORIGIN,
  };
}
