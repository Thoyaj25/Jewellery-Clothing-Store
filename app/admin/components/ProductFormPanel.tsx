"use client";

import { clientImageUploadLimit } from "@/src/lib/uploadLimits";

import Image from "next/image";
import { resolveLegacyBlobImage } from "@/src/lib/legacyBlobAssets";
import { useState, type FormEvent, type ChangeEvent } from "react";
import type { Product } from "@/src/types/product";
import { PRODUCT_CATEGORIES } from "@/src/lib/productCategories";

type Props = {
  editing: Product | null;
  onSuccess: () => void;
  onCancelEdit: () => void;
};

type FormState = {
  name: string;
  category: string;
  price: string;
  stockQuantity: string;
  image: string;
  description: string;
  isVisible: boolean;
};

const getEmptyForm = (): FormState => ({
  name: "",
  category: "",
  price: "",
  stockQuantity: "",
  image: "",
  description: "",
  isVisible: true,
});

const getFormFromProduct = (product: Product | null): FormState => {
  if (!product) {
    return getEmptyForm();
  }

  return {
    name: product.name,
    category: product.category,
    price: product.price.toString(),
    stockQuantity: product.stockQuantity?.toString() ?? "",
    image: product.image,
    description: product.description ?? "",
    isVisible: product.isVisible ?? true,
  };
};

export default function ProductFormPanel({
  editing,
  onSuccess,
  onCancelEdit,
}: Props) {
  const [form, setForm] = useState<FormState>(
    () => getFormFromProduct(editing)
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(() => editing?.image ?? "");

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setErrors([]);

    if (!file.type.startsWith("image/")) {
      setErrors(["Only image files are allowed."]);
      e.target.value = "";
      return;
    }

    const uploadLimit = clientImageUploadLimit();
    if (file.size > uploadLimit.maxBytes) {
      setErrors([uploadLimit.message]);
      e.target.value = "";
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Image upload failed");
      }

      setForm((current) => ({
        ...current,
        image: data.url,
      }));

      setPreview(data.url);
    } catch (error) {
      console.error("IMAGE UPLOAD ERROR:", error);
      setErrors([
        error instanceof Error
          ? error.message
          : "Failed to upload image.",
      ]);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors([]);

    const validation: string[] = [];

    if (form.name.trim().length < 2) {
      validation.push("Name too short");
    }

    const price = Number(form.price);

    if (Number.isNaN(price) || price < 0) {
      validation.push("Invalid price");
    }

    const stockQuantity =
      form.stockQuantity.trim() === ""
        ? null
        : Number(form.stockQuantity);

    if (!editing && stockQuantity === null) {
      validation.push("Stock quantity is required for new products.");
    }

    if (
      stockQuantity !== null &&
      (!Number.isSafeInteger(stockQuantity) ||
        stockQuantity < 0 ||
        stockQuantity > 2147483647)
    ) {
      validation.push("Stock must be a non-negative whole number.");
    }

    if (!form.image.trim()) {
      validation.push("Please upload an image or enter an image URL");
    }

    if (validation.length) {
      setErrors(validation);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(
        editing ? `/api/products/${editing.id}` : "/api/products",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            price,
            stockQuantity,
            isVisible: form.isVisible,
          }),
        }
      );

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Request failed");
      }

      setForm(getEmptyForm());
      setPreview("");
      onSuccess();
    } catch (err) {
      console.error("PRODUCT SAVE ERROR:", err);
      setErrors([
        err instanceof Error ? err.message : "Failed to save product",
      ]);
    } finally {
      setLoading(false);
    }
  };

  const busy = loading || uploading;

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full max-w-4xl space-y-6 rounded-2xl border border-amber-600/20 bg-zinc-900/80 p-5 shadow-xl sm:p-8"
    >
      <h2 className="text-2xl font-semibold tracking-tight text-white">
        {editing ? "Edit Product" : "Add Product"}
      </h2>

      {errors.length > 0 && (
        <div className="text-red-400 text-sm">
          {errors.map((error, index) => (
            <div key={index}>{error}</div>
          ))}
        </div>
      )}

              <div className="space-y-3">
          <label className="block text-sm text-zinc-300">
            Product Title
          </label>

          <input
            placeholder="Enter product title"
            value={form.name}
            onChange={(e) =>
              setForm({ ...form, name: e.target.value })
            }
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-white outline-none transition-colors focus:border-amber-500 disabled:opacity-60"
            disabled={busy}
          />
        </div>

        <div className="space-y-3">
          <label className="block text-sm text-zinc-300">
            Available Stock
          </label>

          <input
            type="number"
            min="0"
            step="1"
            required={!editing}
            placeholder={editing ? "Blank = not configured" : "Enter actual stock quantity"}
            value={form.stockQuantity}
            onChange={(e) =>
              setForm({ ...form, stockQuantity: e.target.value })
            }
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-white outline-none transition-colors focus:border-amber-500 disabled:opacity-60"
            disabled={busy}
          />
        </div>

        <div className="space-y-3">
          <label className="block text-sm text-zinc-300">
            Product Image
          </label>

          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            disabled={busy}
            className="w-full p-2 bg-black text-white file:mr-3 file:rounded file:border-0 file:bg-amber-600 file:px-3 file:py-2 file:text-white"
          />

          {uploading && (
            <p className="text-amber-400 text-sm">
              Uploading image...
            </p>
          )}

          {preview && (
            <div className="mt-2">
              <Image
                src={editing ? resolveLegacyBlobImage(editing.id, preview) : preview}
                alt="Product preview"
                width={160}
                height={160}
                unoptimized
                className="h-40 w-40 rounded object-cover border border-zinc-700"
              />
            </div>
          )}

          <input
            placeholder="Or enter Image URL"
            value={form.image}
            onChange={(e) => {
              setForm({ ...form, image: e.target.value });
              setPreview(e.target.value);
            }}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-white outline-none transition-colors focus:border-amber-500 disabled:opacity-60"
            disabled={busy}
          />
        </div>

        <div className="space-y-3">
          <label className="block text-sm text-zinc-300">
            Price
          </label>

          <input
            placeholder="Enter product price"
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={(e) =>
              setForm({ ...form, price: e.target.value })
            }
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-white outline-none transition-colors focus:border-amber-500 disabled:opacity-60"
            disabled={busy}
          />
        </div>

        <div className="space-y-3">
          <label
            htmlFor="product-category"
            className="block text-sm text-zinc-300"
          >
            Product Category
          </label>
          <select
            id="product-category"
            required
            value={form.category}
            onChange={(e) =>
              setForm({ ...form, category: e.target.value })
            }
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-white outline-none transition-colors focus:border-amber-500 disabled:opacity-60"
            disabled={busy}
          >
            <option value="" disabled>
              Select a category
            </option>
            {form.category &&
              !PRODUCT_CATEGORIES.some((item) => item === form.category) && (
                <option value={form.category}>
                  {form.category} (Existing category)
                </option>
              )}
            {PRODUCT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={form.isVisible}
            onChange={(e) => setForm({ ...form, isVisible: e.target.checked })}
            disabled={busy}
          />
          Visible on website
        </label>

        <textarea
          placeholder="Description"
          value={form.description}
          onChange={(e) =>
            setForm({ ...form, description: e.target.value })
          }
          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-white outline-none transition-colors focus:border-amber-500 disabled:opacity-60"
          disabled={busy}
        />

      <div className="flex flex-wrap gap-3 border-t border-zinc-700 pt-5">
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-amber-600 px-6 py-3 font-semibold text-black transition hover:bg-amber-500 disabled:bg-zinc-600"
        >
          {uploading
            ? "Uploading..."
            : loading
              ? "Saving..."
              : editing
                ? "Update"
                : "Add"}
        </button>

        {editing && (
          <button
            type="button"
            onClick={onCancelEdit}
            disabled={busy}
            className="rounded-xl border border-zinc-600 bg-zinc-800 px-6 py-3 font-medium text-white transition hover:bg-zinc-700 disabled:opacity-60"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
