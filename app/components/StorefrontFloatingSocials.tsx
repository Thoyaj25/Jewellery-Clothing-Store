"use client";

import { usePathname } from "next/navigation";
import FloatingFacebook from "./FloatingFacebook";
import FloatingWhatsApp from "./FloatingWhatsApp";
import FloatingInstagram from "./FloatingInstagram";

export default function StorefrontFloatingSocials() {
  const pathname = usePathname();

  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname === "/cart" || pathname === "/checkout") {
    return null;
  }

  return (
    <div className="uc-desktop-floating-socials">
      <FloatingFacebook />
      <FloatingWhatsApp />
      <FloatingInstagram />
    </div>
  );
}
