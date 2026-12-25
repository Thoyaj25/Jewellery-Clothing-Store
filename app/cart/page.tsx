import type { Metadata } from "next";

export const metadata: Metadata = { title: "Your Shopping Cart", description: "Review your selected products and estimated shipping.", robots: { index: false, follow: true }, alternates: { canonical: "/cart" } };

import CartView from "../components/CartView";

export default function CartPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black text-white">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <CartView />
      </div>
    </div>
  );
}
