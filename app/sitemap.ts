import type { MetadataRoute } from "next";
import { getProducts } from "@/src/lib/getProducts";
import { JEWELLERY_COLLECTIONS } from "@/src/lib/jewelleryCollections";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://ultimate-collections-store.vercel.app";

  const staticRoutes = [
    "",
    "/products",
    "/jewellery",
    "/contact",
    "/reviews",
    "/privacy-policy",
    "/returns-refunds",
    "/shipping-policy",
    "/terms-conditions",
  ];

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
  }));

  const products = await getProducts();

  const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${baseUrl}/product/${product.id}`,
  }));

  const collections = [
    ...JEWELLERY_COLLECTIONS,
    "Other Jewellery",
  ];

  const collectionEntries: MetadataRoute.Sitemap = collections.map(
    (collection) => ({
      url: `${baseUrl}/jewellery?collection=${encodeURIComponent(collection)}`,
    })
  );

  return [...staticEntries, ...collectionEntries, ...productEntries];
}
