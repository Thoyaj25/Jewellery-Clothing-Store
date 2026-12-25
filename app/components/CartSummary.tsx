"use client";

import { FREE_SHIPPING_THRESHOLD } from "@/src/lib/shipping";
import Link from "next/link";

interface CartSummaryProps {
  subtotal: number;
  shippingCost: number;
  itemCount: number;
}

export default function CartSummary({
  subtotal,
  shippingCost,
  itemCount,
}: CartSummaryProps) {
  const total = subtotal + shippingCost;

  return (
    <div className="lg:sticky lg:top-24 rounded-2xl border border-zinc-700 bg-zinc-800 p-6">
      <h2 className="mb-6 text-xl font-bold text-white">
        Order Summary
      </h2>

      <div className="mb-6 space-y-4 border-b border-zinc-700 pb-6">
        <div className="flex justify-between text-zinc-300">
          <span>Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})</span>
          <span>₹{subtotal.toLocaleString("en-IN")}</span>
        </div>

        <div className="flex justify-between text-zinc-300">
          <span>Shipping</span>
          <span className={shippingCost === 0 ? "text-green-400" : ""}>
            {shippingCost === 0 ? "FREE" : `₹${shippingCost}`}
          </span>
        </div>
      </div>

      <div className="mb-6 flex justify-between">
        <span className="text-lg font-semibold text-white">Total</span>
        <span className="text-2xl font-bold text-green-400">
          ₹{total.toLocaleString("en-IN")}
        </span>
      </div>

      {subtotal < FREE_SHIPPING_THRESHOLD && (
        <div className="mb-6 rounded-lg border border-blue-700 bg-blue-900/30 p-3">
          <p className="text-sm text-blue-300">
            Free shipping on orders of ₹2,000 or more, subject to delivery availability.
          </p>
          <p className="mt-1 text-xs text-blue-400">
            Add ₹{(FREE_SHIPPING_THRESHOLD - subtotal).toLocaleString("en-IN")} more to reach the free-shipping threshold.
          </p>
        </div>
      )}

      <div className="space-y-3">
        <Link
          href="/checkout"
          className="block w-full rounded-lg bg-amber-500 px-4 py-3 text-center font-semibold text-black transition-colors hover:bg-amber-400"
        >
          Proceed to Checkout
        </Link>

        <Link
          href="/products"
          className="block w-full rounded-lg border border-zinc-600 px-4 py-3 text-center font-semibold text-white transition-colors hover:border-zinc-500"
        >
          Continue Shopping
        </Link>
      </div>

      <div className="mt-6 space-y-2 border-t border-zinc-700 pt-6 text-center text-xs text-zinc-400">
        <p>Payment and delivery details confirmed on WhatsApp</p>
        <a href="https://wa.me/919490731606?text=Hello%20Ultimate%20Collections%2C%20I%20have%20a%20question%20about%20my%20cart." target="_blank" rel="noopener noreferrer" className="block text-emerald-300 underline">Ask about your cart on WhatsApp</a>
        <Link href="/returns-refunds" className="underline underline-offset-2">
          See returns and exchanges policy
        </Link>
      </div>
    </div>
  );
}