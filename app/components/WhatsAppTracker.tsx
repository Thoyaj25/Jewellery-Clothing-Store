"use client";

import { useEffect } from "react";
import { trackEvent } from "@/src/lib/analytics";

export default function WhatsAppTracker() {
  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (window.location.pathname.startsWith("/admin")) return;
      if (!(event.target instanceof Element)) return;

      const anchor = event.target.closest("a[href]");
      if (!anchor) return;

      try {
        const url = new URL(anchor.getAttribute("href") || "", location.origin);

        if (["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(url.hostname)) {
          trackEvent("whatsapp_click", {
            page_path: location.pathname,
          });
        }
      } catch {
        // Ignore invalid URLs.
      }
    };

    document.addEventListener("click", handler, true);
    return () => document.removeEventListener("click", handler, true);
  }, []);

  return null;
}
