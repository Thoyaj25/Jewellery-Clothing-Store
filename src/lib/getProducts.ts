import type { Product } from "@/src/types/product";
import { getVisibleProducts as getVisibleProductsFromService } from "@/src/services/productService";

// Keep this legacy listing copy accurate on the storefront and in the feed.
// Once the stored description is corrected in admin, this becomes a no-op.
function correctLegacyShippingCopy(product: Product): Product {
  if (
    product.id !== 97 ||
    product.name !== "Divine Heritage Layered Temple Haram Jewellery Set" ||
    !product.description
  ) {
    return product;
  }

  const description = product.description.replace(
    /\s+with 1540 With Free Shipping\.[ \t\r\n]*$/i,
    ".",
  );

  return description === product.description
    ? product
    : { ...product, description };
}

export async function getProducts(): Promise<Product[]> {
  const products = await getVisibleProductsFromService();
  return products.map(correctLegacyShippingCopy);
}
