"use client";

import { STORE_WHATSAPP_NUMBER, buildStoreWhatsAppUrl } from "@/src/lib/storeWhatsApp";
import { trackEvent } from "@/src/lib/analytics";

import React from "react";
import { buildProductWhatsAppOrderMessage } from "@/src/lib/whatsappOrder";
import { useCart } from "@/app/context/CartProvider";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "@/app/components/SocialIcons";

export default function OrderButtons({
  product,
  whatsappNumber,
  instagramHandle,
}: {
  product: { id: string | number; name: string; price: number };
  whatsappNumber?: string;
  instagramHandle?: string;
}) {
  const { items } = useCart();

  const openWhatsApp = () => {
    if (whatsappNumber !== STORE_WHATSAPP_NUMBER) return;
    const msg = buildProductWhatsAppOrderMessage(product, items);
    const url = buildStoreWhatsAppUrl(msg);
    trackEvent("whatsapp_click", {
      item_id: String(product.id),
      page_path: window.location.pathname,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="w-full flex flex-wrap items-center gap-3">
      {whatsappNumber === STORE_WHATSAPP_NUMBER && (
        <button
          type="button"
          onClick={openWhatsApp}
          aria-label="Order via WhatsApp"
          title="Order via WhatsApp"
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#166534] px-3 py-2 font-semibold text-white hover:bg-[#15803d]"
        >
          <WhatsAppIcon className="h-6 w-6" />
          Order via WhatsApp
        </button>
      )}

      {instagramHandle && (
        <a
          href={`https://instagram.com/${instagramHandle}`}
          target="_blank"
          rel="noreferrer"
          aria-label="Message on Instagram"
          title="Message on Instagram"
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-700 text-zinc-200 hover:border-amber-400"
        >
          <InstagramIcon className="h-7 w-7" />
        </a>
      )}

      <a
        href="https://www.facebook.com/durgapj.badri9974"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Visit Ultimate Collections on Facebook"
        title="Facebook"
        className="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-700 text-zinc-200 hover:border-amber-400"
      >
        <FacebookIcon className="h-7 w-7" />
      </a>
    </div>
  );
}
