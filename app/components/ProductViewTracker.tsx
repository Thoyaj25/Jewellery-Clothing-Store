"use client";

import { useEffect, useRef } from "react";
import { trackEvent, analyticsItem } from "@/src/lib/analytics";

export default function ProductViewTracker({
  id, name, price,
}: {
  id: string | number;
  name: string;
  price: number;
}) {
  const lastViewed = useRef<string | null>(null);

  useEffect(() => {
    if (lastViewed.current === String(id)) return;
    lastViewed.current = String(id);

    trackEvent("view_item", {
      ecommerce: {
        currency: "INR",
        value: price,
        items: [analyticsItem({ id, name, price })],
      },
    });
  }, [id, name, price]);

  return null;
}
