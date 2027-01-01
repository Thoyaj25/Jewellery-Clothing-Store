import type { Metadata } from "next";
import { STORE_INDEXABLE } from "@/src/lib/storeOrigin";

// A private, browser-local saved-items utility is not a search landing page.
export const metadata: Metadata = {
  title: "My Wishlist",
  description: "Save your favourite Ultimate Collections products to revisit later.",
  alternates: { canonical: "/wishlist" },
  robots: { index: false, follow: STORE_INDEXABLE },
  openGraph: {
    title: "My Wishlist | Ultimate Collections",
    description: "Save your favourite Ultimate Collections products to revisit later.",
    url: "/wishlist",
    siteName: "Ultimate Collections",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "My Wishlist | Ultimate Collections",
    description: "Save your favourite Ultimate Collections products to revisit later.",
  },
};

export default function WishlistLayout({ children }: { children: React.ReactNode }) {
  return children;
}
