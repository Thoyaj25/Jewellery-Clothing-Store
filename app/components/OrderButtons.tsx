"use client";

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
    if (!whatsappNumber) return;
    const msg = buildProductWhatsAppOrderMessage(product, items);
    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
    trackEvent("whatsapp_click", {
      item_id: String(product.id),
      page_path: window.location.pathname,
    });
    window.open(url, "_blank");
  };

  return (
    <div className="mt-4 flex items-center gap-4">
      {whatsappNumber && (
        <button
          type="button"
          onClick={openWhatsApp}
          aria-label="Order via WhatsApp"
          title="Order via WhatsApp"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md transition-transform hover:scale-110"
        >
          <WhatsAppIcon className="h-7 w-7" />
        </button>
      )}

      {instagramHandle && (
        <a
          href={`https://instagram.com/${instagramHandle}`}
          target="_blank"
          rel="noreferrer"
          aria-label="Message on Instagram"
          title="Message on Instagram"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-purple-600 via-pink-500 to-orange-400 text-white shadow-md transition-transform hover:scale-110"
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
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1877F2] text-white shadow-md transition-transform hover:scale-110"
      >
        <FacebookIcon className="h-7 w-7" />
      </a>
    </div>
  );
}
