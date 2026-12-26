import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "x9uetgt5sjp0nmjw.public.blob.vercel-storage.com",
      },
    ],
    unoptimized: false,
  },

  async headers() {
    const configured = process.env.NEXT_PUBLIC_STORE_INDEXING_ENABLED;
    if (configured === undefined || configured === "true") return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },

  async redirects() {
    return [
      {
        source: "/shop",
        destination: "/",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
