import Script from "next/script";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import Header from "./components/Header";
import WhatsAppTracker from "./components/WhatsAppTracker";
import Footer from "./components/Footer";
import ShoppingAssistant from "./components/ShoppingAssistant";
import StoreToastContainer from "./components/StoreToastContainer";
import StorefrontFloatingSocials from "./components/StorefrontFloatingSocials";
import { CartProvider } from "./context/CartProvider";
import { WishlistProvider } from "./context/WishlistProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Premium Jewellery, Handbags & Indian Fashion | Ultimate Collections",
    template: "%s | Ultimate Collections",
  },

  description:
    "Explore elegant handcrafted jewellery, designer handbags, sarees, kurtis and Indian fashion at Ultimate Collections. Discover beautiful styles for every occasion.",

  keywords: [
    "handcrafted jewellery",
    "imitation jewellery",
    "fashion wear",
    "handbags",
    "sarees",
    "kurtis",
    "kids wear",
    "Ultimate Collections",
  ],

  metadataBase: new URL(
    "https://ultimate-collections-store.vercel.app"
  ),

  alternates: {
    canonical: "/",
  },

  icons: {
    icon: "/icon.svg",
  },

  openGraph: {
    title: "Premium Jewellery, Handbags & Indian Fashion | Ultimate Collections",
    description:
      "Shop elegant jewellery, designer handbags, sarees and kurtis at Ultimate Collections. Discover fashion for every occasion.",
    url: "https://ultimate-collections-store.vercel.app",
    siteName: "Ultimate Collections",
    locale: "en_IN",
    type: "website",

    images: [
      {
        url: "/og-storefront.jpg",
        width: 1200,
        height: 630,
        alt: "Premium Jewellery, Handbags & Indian Fashion | Ultimate Collections",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Premium Jewellery, Handbags & Indian Fashion | Ultimate Collections",
    description:
      "Shop elegant jewellery, designer handbags, sarees and kurtis at Ultimate Collections. Discover fashion for every occasion.",
    images: ["/og-storefront.jpg"],
  },

  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-screen flex flex-col bg-black text-white">
        <CartProvider>
          <WishlistProvider>
            <Header />
            <ShoppingAssistant />
            <main className="flex-1">{children}</main>
            <Footer />
            <StorefrontFloatingSocials />
            <StoreToastContainer />
            <WhatsAppTracker />
          </WishlistProvider>
        </CartProvider>
      
      <Script id="ultimate-gtm" strategy="afterInteractive">
        {`(function(w,d,s,l,i){w[l]=w[l]||[];
        w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});
        var f=d.getElementsByTagName(s)[0],
        j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';
        j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;
        f.parentNode.insertBefore(j,f);
        })(window,document,'script','dataLayer','GTM-5G2JP6TT');`}
      </Script>

      </body>
    </html>
  );
}