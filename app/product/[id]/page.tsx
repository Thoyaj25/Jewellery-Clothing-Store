import { STORE_WHATSAPP_NUMBER } from "@/src/lib/storeWhatsApp";
import { STORE_INDEXABLE, STORE_ORIGIN } from "@/src/lib/storeOrigin";
import Image from "next/image";
import { isNeonProductMediaPath } from "@/src/lib/neonProductMediaPath";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { getProducts } from "@/src/lib/getProducts";
import AddToCart from "@/app/components/AddToCart";
import ProductViewTracker from "@/app/components/ProductViewTracker";
import ProductImageViewer from "@/app/components/ProductImageViewer";
import OrderButtons from "@/app/components/OrderButtons";
import ProductCard from "@/app/components/ProductCard";
import { getStorefrontCategory } from "@/src/lib/storefrontCategory";
import { formatINR } from "@/src/lib/formatINR";
import WishlistButton from "@/app/components/WishlistButton";

export const dynamic = "force-dynamic";

const BASE_URL = STORE_ORIGIN;

type Props = {
  params: Promise<{
    id: string;
  }>;
};

async function findProduct(id: string) {
  const productId = Number(id);

  if (!Number.isSafeInteger(productId) || productId <= 0) {
    return null;
  }

  const products = await getProducts();
  return products.find((product) => product.id === productId) ?? null;
}

function getProductDescription(product: {
  name: string;
  category: string;
  description: string | null;
}) {
  const description =
    product.description?.trim() ||
    `${product.name} from our ${product.category} collection at Ultimate Collections. Discover elegant Indian fashion and accessories.`;

  return description.length > 160
    ? `${description.slice(0, 157).trimEnd()}...`
    : description;
}

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await findProduct(id);

  if (!product) {
    return {
      title: "Product Not Found",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title = `${product.name} | ${product.id === 30 ? getStorefrontCategory(product) : product.category}`;
  const description = getProductDescription(product);
  const canonical = `/product/${product.id}`;

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Ultimate Collections",
      locale: "en_IN",
      type: "website",
      images: [
        {
          url: product.image,
          alt: product.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [product.image],
    },
    robots: {
      index: STORE_INDEXABLE,
      follow: STORE_INDEXABLE,
    },
  };
}

export default async function ProductById({ params }: Props) {
  const { id } = await params;
  const product = await findProduct(id);

  if (!product) {
    notFound();
  }

  const description = getProductDescription(product);
  const productUrl = `${BASE_URL}/product/${product.id}`;
  const imageUrl = new URL(product.image, BASE_URL).toString();
  const price = Number(product.price);

  const availability =
    product.stockQuantity == null
      ? undefined
      : product.stockQuantity > 0
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock";

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description,
    image: [imageUrl],
    category: getStorefrontCategory(product),
    sku: String(product.id),
    url: productUrl,
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "INR",
      price: price.toString(),
      ...(availability ? { availability } : {}),
    },
  };

  const category = getStorefrontCategory(product);
  const sizeEnquiry = ["Kids Wear", "Kurtis", "Sarees", "Handmade Bangles", "Bangles & Kadas", "Other Clothing"].includes(category);
  const colourEnquiry = /colou?r variations/i.test(product.description ?? "");
  const related = (await getProducts()).filter((p) => p.id !== product.id && getStorefrontCategory(p) === category && (p.stockQuantity ?? 0) > 0).slice(0, 4);
  const breadcrumb = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: BASE_URL }, { "@type": "ListItem", position: 2, name: "Products", item: `${BASE_URL}/products` }, { "@type": "ListItem", position: 3, name: product.name, item: productUrl }] };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-12">
      <ProductViewTracker id={product.id} name={product.name} price={price} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([productSchema, breadcrumb]).replace(/</g, "\\u003c"),
        }}
      />

      <div className="grid grid-cols-1 gap-8 md:!grid-cols-2">
        <div>
          <Image
            src={product.image} unoptimized={isNeonProductMediaPath(product.image)}
            alt={product.name}
            width={600}
            height={600}
            sizes="(max-width: 639px) calc(100vw - 2rem), (max-width: 767px) calc(100vw - 3rem), (max-width: 1151px) calc(50vw - 2.5rem), 33.5rem"
            loading="eager"
            fetchPriority="high"
            className="h-[300px] w-full rounded-lg bg-zinc-950 object-contain sm:!h-[420px]"
          />

          <ProductImageViewer
            src={product.image}
            alt={product.name}
          />
        </div>

        <div className="flex flex-col">
          <p className="text-sm uppercase tracking-wide text-amber-500">
            {category}
          </p>

          <h1 className="mt-2 font-serif text-3xl font-normal leading-tight tracking-tight text-white md:text-4xl">
            {product.name}
          </h1>

          <p className="mt-4 text-3xl font-semibold text-amber-500">
            {formatINR(price)}
          </p>

          {product.stockQuantity == null && <p className="mt-3 text-sm text-amber-200">Availability to be confirmed on WhatsApp.</p>}
          {product.stockQuantity != null && (
            <div className="mt-4">
              <span
                className={`inline-flex rounded-full border px-3 py-1.5 text-sm font-medium ${
                  product.stockQuantity === 0
                    ? "border-red-800/50 bg-red-950 text-red-300"
                    : product.stockQuantity === 1
                      ? "border-amber-700/50 bg-amber-950 text-amber-300"
                      : "border-emerald-800/50 bg-emerald-950 text-emerald-300"
                }`}
              >
                {product.stockQuantity === 0
                  ? "Out of Stock"
                  : product.stockQuantity === 1
                    ? `Only ${product.stockQuantity} Left`
                    : "In Stock"}
              </span>
            </div>
          )}

          <p className="mt-6 leading-relaxed text-gray-300">
            {product.description || product.name}
          </p>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border border-zinc-800 p-3 text-sm">
            <dt className="text-zinc-400">Collection</dt><dd>{category}</dd>
            <dt className="text-zinc-400">Product ID</dt><dd>{product.id}</dd>
            <dt className="text-zinc-400">Availability</dt><dd>{product.stockQuantity == null ? "Confirm with store" : product.stockQuantity === 0 ? "Out of stock" : "In stock"}</dd>
          </dl>
          {(sizeEnquiry || colourEnquiry) && (
            <p className="mt-4 rounded-lg border border-amber-600/40 p-3 text-sm text-amber-100">{colourEnquiry ? "Please confirm your preferred colour and availability" : "Please confirm your required size/measurements and availability"} with us via WhatsApp before ordering. Specific option stock is not yet listed online.</p>
          )}

          <div className="mt-6 flex flex-col items-start gap-3 [&>div]:mt-0 [&>button]:mt-0">
            <AddToCart
              product={{
                id: product.id,
                name: product.name,
                price,
                image: product.image,
                stockQuantity: product.stockQuantity,
              }}
            />

            <WishlistButton
              product={{
                id: product.id,
                name: product.name,
                price,
                image: product.image,
              }}
            />

            <OrderButtons
              product={{
                id: product.id,
                name: product.name,
                price,
              }}
              whatsappNumber={STORE_WHATSAPP_NUMBER}
              instagramHandle={process.env.NEXT_PUBLIC_INSTAGRAM_HANDLE}
            />
          </div>

          <section
            aria-label="Shopping information"
            className="mt-8 border-t border-zinc-800 pt-6"
          >
            <h2 className="text-lg font-semibold text-white">
              Shopping Information
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              We confirm stock, delivery estimates and available payment options on WhatsApp before accepting your order. Online payment is not enabled.
            </p>

            <nav
              aria-label="Shopping policies and support"
              className="mt-4 flex flex-wrap gap-x-5 gap-y-3 text-sm"
            >
              <Link href="/shipping-policy" className="text-amber-400 underline-offset-4 hover:underline">
                Shipping & Delivery
              </Link>

              <Link href="/returns-refunds" className="text-amber-400 underline-offset-4 hover:underline">
                Returns & Refunds
              </Link>

              <Link href="/contact" className="text-amber-400 underline-offset-4 hover:underline">
                Contact Support
              </Link>
            </nav>
          </section>
        </div>
      </div>
      {related.length > 0 && <section className="mt-12 border-t border-zinc-800 pt-8" aria-label="Related products"><h2 className="mb-5 font-serif text-2xl text-amber-300">You may also like</h2><div className="uc-product-grid">{related.map((item) => <ProductCard key={item.id} product={item} />)}</div></section>}
    </div>
  );
}
