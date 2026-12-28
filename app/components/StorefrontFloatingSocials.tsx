"use client";

import { buildStoreWhatsAppUrl } from "@/src/lib/storeWhatsApp";
import { usePathname } from "next/navigation";
import FloatingFacebook from "./FloatingFacebook";
import FloatingWhatsApp from "./FloatingWhatsApp";
import FloatingInstagram from "./FloatingInstagram";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "./SocialIcons";

export default function StorefrontFloatingSocials() {
  const pathname = usePathname();

  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname === "/cart" || pathname === "/checkout") {
    return null;
  }

  return (
    <>
      <div className="uc-desktop-floating-socials">
        <FloatingFacebook />
        <FloatingWhatsApp />
        <FloatingInstagram />
      </div>
      <nav className="uc-mobile-floating-socials" aria-label="Contact Ultimate Collections">
        <a href={buildStoreWhatsAppUrl("Hello Ultimate Collections! I would like to know more about your products")} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp" title="WhatsApp" className="uc-mobile-social bg-green-600 text-white">
          <WhatsAppIcon className="h-6 w-6" />
        </a>
        <a href="https://instagram.com/durgapj.badri" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram" className="uc-mobile-social bg-gradient-to-tr from-purple-600 via-pink-500 to-orange-400 text-white">
          <InstagramIcon className="h-6 w-6" />
        </a>
        <a href="https://www.facebook.com/durgapj.badri9974" target="_blank" rel="noopener noreferrer" aria-label="Visit Ultimate Collections on Facebook" title="Facebook" className="uc-mobile-social bg-[#1877F2] text-white">
          <FacebookIcon className="h-6 w-6" />
        </a>
      </nav>
    </>
  );
}
