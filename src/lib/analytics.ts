"use client";

export function trackEvent(
  event: string,
  params: Record<string, unknown> = {}
) {
  if (typeof window === "undefined") return;

  try {
    const w = window as Window & { dataLayer?: unknown[] };
    w.dataLayer = w.dataLayer || [];

    if (params.ecommerce) {
      w.dataLayer.push({ ecommerce: null });
    }

    w.dataLayer.push({ ...params, event });
  } catch {
    // Analytics must never interrupt shopping.
  }
}

export function analyticsItem(item: {
  id: string | number;
  name: string;
  price: number;
  quantity?: number;
}) {
  return {
    item_id: String(item.id),
    item_name: item.name,
    price: Number(item.price),
    quantity: item.quantity ?? 1,
  };
}
