"use client";

import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { toast } from "react-toastify";
import { useCart } from "../context/CartProvider";

type Product = {
  id: string | number;
  name: string;
  price: number;
  image?: string;
  stockQuantity?: number | null;
};

export default function AddToCart({ product }: { product: Product }) {
  const { addItem, items, mounted } = useCart();
  const [requested, setRequested] = useState(1);
  const inCart = items.find((item) => String(item.id) === String(product.id))?.quantity ?? 0;
  const remaining = Math.max(0, Math.min(product.stockQuantity ?? 99, 99) - inCart);
  const qty = Math.min(requested, remaining);
  const disabled = !mounted || remaining === 0;

  function handleAddToCart() {
    if (disabled || qty < 1) return;
    addItem({ id: product.id, name: product.name, price: product.price, image: product.image }, qty);
    setRequested(1);
    toast.success(`${product.name} added to cart!`, { containerId: "store", toastId: `cart-${product.id}` });
  }

  return (
    <div className="w-full space-y-3">
      <div className="flex items-center gap-3">
        <span className="text-sm text-zinc-300">Quantity</span>
        <button type="button" aria-label="Decrease product quantity" disabled={disabled || qty <= 1} onClick={() => setRequested(Math.max(1, qty - 1))} className="h-11 w-11 rounded-lg border border-zinc-700 disabled:opacity-40">−</button>
        <output aria-label="Selected quantity" className="min-w-8 text-center">{qty}</output>
        <button type="button" aria-label="Increase product quantity" disabled={disabled || qty >= remaining} onClick={() => setRequested(qty + 1)} className="h-11 w-11 rounded-lg border border-zinc-700 disabled:opacity-40">+</button>
      </div>
      <button type="button" onClick={handleAddToCart} disabled={disabled} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-amber-600 to-amber-500 px-4 py-3 font-semibold text-black shadow-md disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-amber-400">
        <ShoppingCart className="h-5 w-5" aria-hidden="true" />
        {!mounted ? "Loading cart…" : product.stockQuantity === 0 ? "Out of Stock" : remaining === 0 ? "Available quantity already in cart" : "Add to Cart"}
      </button>
    </div>
  );
}
