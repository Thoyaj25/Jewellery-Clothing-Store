"use client";

import { buildStoreWhatsAppUrl } from "@/src/lib/storeWhatsApp";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { finderCategories, finderOccasions } from "@/src/lib/shoppingFinder";

type Match = { id: number; name: string; price: number };
type Result = { kind: "idle" | "loading" | "error" } | { kind: "done"; products: Match[] };

const fieldStyle = "mt-1 min-h-10 w-full rounded-lg border border-amber-500/40 bg-zinc-950 px-2 py-1.5 text-white";

export default function ShoppingProductFinder({ onBack, onSelect }: { onBack: () => void; onSelect: () => void }) {
  const [result, setResult] = useState<Result>({ kind: "idle" });

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const field of ["category", "occasion", "budget"]) {
      const value = form.get(field);
      if (typeof value === "string") params.set(field, value);
    }
    setResult({ kind: "loading" });
    try {
      const response = await fetch(`/api/shopping-assistant?${params}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Unavailable");
      const data: { products: Match[] } = await response.json();
      setResult({ kind: "done", products: data.products });
    } catch {
      setResult({ kind: "error" });
    }
  }

  return (
    <div className="space-y-3 text-sm">
      <button type="button" onClick={onBack} className="min-h-9 text-xs font-semibold text-amber-200">
        ← Back to Menu
      </button>
      <form onSubmit={search}>
        <fieldset disabled={result.kind === "loading"} className="grid grid-cols-2 gap-2">
          <label className="col-span-2 text-xs text-amber-100">
            Category
            <select name="category" className={fieldStyle}>
              {finderCategories.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label className="min-w-0 text-xs text-amber-100">
            Occasion
            <select name="occasion" className={fieldStyle}>
              {finderOccasions.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label className="min-w-0 text-xs text-amber-100">
            Max price (₹)
            <input name="budget" type="number" min="1" max="999999" step="1" placeholder="Optional" className={fieldStyle} />
          </label>
          <button type="submit" className="col-span-2 min-h-10 rounded-lg bg-amber-400 px-3 py-2 font-semibold text-zinc-950 disabled:opacity-70">
            {result.kind === "loading" ? "Finding products…" : "Show matches"}
          </button>
        </fieldset>
      </form>
      <div aria-live="polite" aria-busy={result.kind === "loading"}>
        {result.kind === "done" && result.products.length > 0 && (
          <>
            <ul className="space-y-2">
              {result.products.map(({ id, name, price }) => (
                <li key={id}>
                  <Link onClick={onSelect} href={`/product/${id}`} className="block rounded-lg border border-amber-500/30 p-2 text-amber-100 underline underline-offset-2">
                    {name} · ₹{price.toLocaleString("en-IN")}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-zinc-300">Product prices exclude shipping.</p>
          </>
        )}
        {(result.kind === "error" || (result.kind === "done" && result.products.length === 0)) && (
          <p className="text-sm text-zinc-200">
            {result.kind === "error" ? "Product search is unavailable right now." : "No in-stock matches. Try a different category, occasion, or budget."}{" "}
            <a
              href={buildStoreWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-amber-200 underline"
            >
              Ask us on WhatsApp
            </a>.
          </p>
        )}
      </div>
    </div>
  );
}
