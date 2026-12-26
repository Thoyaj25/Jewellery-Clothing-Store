import StoreStructuredData from "@/app/components/StoreStructuredData";
import type { Metadata } from "next";
import ProductGrid from "@/app/components/ProductGrid";
import { getProducts } from "@/src/lib/getProducts";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop All Products",
  description:
    "Browse the full range at Ultimate Collections, including jewellery, handbags, sarees, kurtis, kids wear and accessories.",
  alternates: {
    canonical: "/products",
  },
  openGraph: {
    title: "Shop All Products | Ultimate Collections",
    description:
      "Browse jewellery, handbags, sarees, kurtis, kids wear and accessories at Ultimate Collections.",
    url: "/products",
    siteName: "Ultimate Collections",
    locale: "en_IN",
    type: "website",
  },
};

const PRIORITY_PRODUCT_NAME = "Designer Clutch";

function prioritizeProductOrder(products: Awaited<ReturnType<typeof getProducts>>) {
  const index = products.findIndex(
    (product) => product.name === PRIORITY_PRODUCT_NAME
  );

  if (index <= 0) {
    return products;
  }

  const prioritizedProduct = products[index];
  return [
    prioritizedProduct,
    ...products.slice(0, index),
    ...products.slice(index + 1),
  ];
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[]; q?: string | string[] }>;
}) {
  const params = await searchParams;
  const initialCategory =
    typeof params.category === "string" ? params.category : undefined;

  const initialSearch = typeof params.q === "string" ? params.q.slice(0, 120) : "";
  const products = await getProducts();

  const mapped = prioritizeProductOrder(products).map((p) => ({
    ...p,
    description: p.description ?? "",
  }));

  return (
    <section className="max-w-6xl mx-auto px-4 pt-8 pb-4">
      {!initialSearch && !initialCategory && <StoreStructuredData products={mapped} />}
      <h1 className="text-3xl font-light text-white mb-6">
        Products
      </h1>

      <ProductGrid key={`${initialCategory ?? "All"}:${initialSearch}`} products={mapped} initialCategory={initialCategory} initialSearch={initialSearch} />
    </section>
  );
}