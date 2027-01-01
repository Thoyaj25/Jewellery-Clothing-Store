import { STORE_INDEXABLE } from "@/src/lib/storeOrigin";
import StoreStructuredData from "@/app/components/StoreStructuredData";
import type { Metadata } from "next";
import Link from "next/link";
import { getProducts } from "@/src/lib/getProducts";
import ProductCard from "../components/ProductCard";
import {
  getJewelleryCollection,
} from "@/src/lib/jewelleryCollections";
import { PUBLIC_JEWELLERY_COLLECTIONS as COLLECTIONS, resolveJewelleryCollection, jewelleryCollectionPath } from "@/src/lib/jewellerySeo";

export const dynamic = "force-dynamic";

const COLLECTION_SEO: Record<string, { title: string; description: string }> = {
  "Bridal Sets": {
    title: "Bridal Jewellery Sets",
    description: "Explore elegant bridal jewellery sets at Ultimate Collections. Discover traditional designs for weddings, celebrations and special occasions.",
  },
  "Long Harams": {
    title: "Long Haram Jewellery",
    description: "Discover beautiful long haram jewellery designs at Ultimate Collections, with traditional styles for weddings and festive occasions.",
  },
  "Handmade Bangles": {
    title: "Handmade Bangles",
    description: "Shop beautiful handmade bangles at Ultimate Collections. Explore distinctive designs for traditional and festive outfits.",
  },
  "Bangles & Kadas": {
    title: "Bangles & Kadas",
    description: "Explore bangles and kada designs at Ultimate Collections for everyday wear and special occasions.",
  },
  "Necklace Sets": {
    title: "Necklace Sets",
    description: "Discover elegant necklace sets at Ultimate Collections for celebrations, weddings and gifting.",
  },
  "Other Jewellery": {
    title: "Other Jewellery",
    description: "Explore more jewellery designs at Ultimate Collections for everyday styling and special occasions.",
  },
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ collection?: string | string[] }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const selected = resolveJewelleryCollection(params.collection);
  const seo = selected ? COLLECTION_SEO[selected] : {
    title: "Imitation & Bridal Jewellery Collections",
    description: "Browse all our jewellery collections, from bridal sets and long harams to handmade bangles, kadas, necklaces and earrings.",
  };
  const canonical = jewelleryCollectionPath(selected);

  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical },
    openGraph: {
      title: `${seo.title} | Ultimate Collections`,
      description: seo.description,
      url: canonical,
      siteName: "Ultimate Collections",
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      card: "summary",
      title: `${seo.title} | Ultimate Collections`,
      description: seo.description,
    },
    robots: { index: STORE_INDEXABLE, follow: STORE_INDEXABLE },
  };
}

// Reviewed existing jewellery products outside the five main groups.
// New Earrings and Other Jewellery products are included automatically.
const OTHER_JEWELLERY_IDS = new Set([
  10, 14, 15, 16, 17, 18,
  35, 40, 47, 48, 72,
]);

export default async function JewelleryPage({
  searchParams,
}: {
  searchParams: Promise<{ collection?: string | string[] }>;
}) {
  const params = await searchParams;
  const allProducts = await getProducts();

  const groups = COLLECTIONS.map((name) => {
    const products = allProducts.filter((product) => {
      const collection = getJewelleryCollection(product);

      if (name !== "Other Jewellery") {
        return collection === name;
      }

      return (
        collection === null &&
        (
          OTHER_JEWELLERY_IDS.has(product.id) ||
          product.category === "Other Jewellery" ||
          product.category === "Earrings"
        )
      );
    });

    return { name, products };
  });

  const requested = resolveJewelleryCollection(params.collection);
  const selected = groups.find((group) => group.name === requested);
  // The parent is a genuine collection overview, not a duplicate Bridal Sets page.
  const visibleGroups = selected ? [selected] : groups.map((group) => ({
    ...group,
    products: group.products.slice(0, 3),
  }));

  return (
    <section className="min-h-screen bg-black px-4 py-12 text-white">
      <StoreStructuredData products={visibleGroups.flatMap((group) => group.products)} />
      <div className="mx-auto max-w-6xl">
        <header className="mb-10 text-center">
          <h1 className="font-serif text-3xl text-amber-400 sm:text-4xl">
            {selected ? selected.name : "Explore Our Jewellery Collections"}
          </h1>
          <p className="mt-3 text-zinc-400">
            {selected ? COLLECTION_SEO[selected.name].description : "Discover all our jewellery collections, then explore each collection in full."}
          </p>
        </header>

        <nav
          aria-label="Jewellery collections"
          className="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-3"
        >
          {groups.map((group) => {
            const active = group.name === selected?.name;

            return (
              <Link
                key={group.name}
                href={jewelleryCollectionPath(group.name)}
                aria-current={active ? "page" : undefined}
                className={`rounded-xl border p-4 text-center transition ${
                  active
                    ? "border-amber-400 bg-amber-950/40 text-amber-300"
                    : "border-amber-600/20 bg-zinc-950 text-white hover:border-amber-500/60"
                }`}
              >
                <span className="block font-medium">
                  {group.name}
                </span>
                <span className="mt-1 block text-xs text-zinc-400">
                  {group.products.length} products
                </span>
              </Link>
            );
          })}
        </nav>

        {selected && (
          <Link href="/jewellery" className="mb-8 inline-block text-sm text-amber-300 hover:underline">
            ← All jewellery collections
          </Link>
        )}

        {visibleGroups.map((group) => (
          <section key={group.name} className="mb-12">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-2xl text-amber-400">
                {group.name}
              </h2>
              <Link
                href={selected ? "/products" : jewelleryCollectionPath(group.name)}
                className="text-sm text-amber-300 hover:underline"
              >
                {selected ? "Shop All Products" : `View all ${group.name}`}
              </Link>
            </div>

            {group.products.length === 0 ? (
              <p className="py-12 text-center text-zinc-400">
                No products currently available in this collection.
              </p>
            ) : (
              <div className="uc-product-grid grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {group.products.map((product, index) => (
                  <ProductCard key={product.id} product={product} priorityImage={index === 0 && group === visibleGroups[0]} />
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </section>
  );
}
