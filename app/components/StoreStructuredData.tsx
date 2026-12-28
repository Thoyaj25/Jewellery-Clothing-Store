import { STORE_TELEPHONE_E164 } from "@/src/lib/storeWhatsApp";
import { STORE_ORIGIN } from "@/src/lib/storeOrigin";
import type { Product } from "@/src/domain/product";
const base = STORE_ORIGIN;
export default function StoreStructuredData({ products, home = false }: { products: Product[]; home?: boolean }) {
  const data = [
    ...(home ? [{ "@context": "https://schema.org", "@type": "Organization", name: "Ultimate Collections", url: base, logo: `${base}/images/ultimate-collections-logo-transparent.png`, telephone: STORE_TELEPHONE_E164, email: "prasadpj509@gmail.com" }, { "@context": "https://schema.org", "@type": "WebSite", name: "Ultimate Collections", url: base }] : []),
    { "@context": "https://schema.org", "@type": "ItemList", itemListElement: products.slice(0, 12).map((p, index) => ({ "@type": "ListItem", position: index + 1, name: p.name, url: `${base}/product/${p.id}` })) },
  ];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
