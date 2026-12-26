"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import ShoppingAssistant from "./ShoppingAssistant";
import StorefrontFloatingSocials from "./StorefrontFloatingSocials";
import { getStorefrontDockMode } from "@/src/lib/storefrontDock";

export default function StorefrontDock() {
  const pathname = usePathname();
  const mode = getStorefrontDockMode(pathname);
  const browsing = mode === "browse";

  // Mobile browsing uses a reserved viewport strip rather than overlaying the page.
  // Next's document scroll reset does not reset this scroll container.
  useEffect(() => {
    if (browsing && window.matchMedia("(max-width: 767px)").matches) {
      document.body.scrollTop = 0;
    }
  }, [pathname, browsing]);

  if (mode === "hidden") return null;

  return (
    <div className="uc-storefront-dock" data-browse={browsing ? "true" : "false"}>
      <ShoppingAssistant key={pathname} />
      <StorefrontFloatingSocials />
    </div>
  );
}
