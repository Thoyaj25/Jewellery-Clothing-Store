import { STORE_INDEXABLE } from "@/src/lib/storeOrigin";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Checkout", description: "Review your delivery details and send an order request.", robots: { index: false, follow: STORE_INDEXABLE }, alternates: { canonical: "/checkout" } };

export default function CheckoutLayout({ children }: { children: React.ReactNode }) { return children; }
