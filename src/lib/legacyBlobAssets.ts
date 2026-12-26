import type { Product } from "@/src/types/product";

type LegacyBlobAsset = {
  source: string;
  path: string;
  sha256: string;
  bytes: number;
  width: number;
  height: number;
  mime: string;
};

// Only exact legacy ID/URL pairs are changed for the opted-in deployment.
// This preserves original database image values and owner edits. The flag is
// public because both server rendering and client previews must agree.
export const LEGACY_BLOB_ASSETS: Readonly<Partial<Record<number, LegacyBlobAsset>>> = {
  "22": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1791018729756-Screenshot-2026-10-02-220909.png",
    "path": "/products/legacy-blob/22-f823d1f7799c.png",
    "sha256": "f823d1f7799c67ed09f6d6f566668c4c2b7a0d01f1f7e64d270d8df9576d5314",
    "bytes": 661069,
    "width": 665,
    "height": 666,
    "mime": "image/png"
  },
  "23": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1791018977004-WhatsApp-Image-2026-09-28-at-12.53.55-PM.jpeg",
    "path": "/products/legacy-blob/23-5f2d99d353b0.jpg",
    "sha256": "5f2d99d353b0df82d2f12c0350eaa4dc54d3fae2281451a5827d99f7a5340370",
    "bytes": 192194,
    "width": 1280,
    "height": 1280,
    "mime": "image/jpeg"
  },
  "24": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1791019055781-WhatsApp-Image-2026-09-28-at-12.53.14-PM.jpeg",
    "path": "/products/legacy-blob/24-acdceead00a4.jpg",
    "sha256": "acdceead00a46b1df3730a358e1d2ab3a45ac6f7fb9d2635568b4c5bcf55ce31",
    "bytes": 200278,
    "width": 899,
    "height": 1599,
    "mime": "image/jpeg"
  },
  "33": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790960121219-Screenshot-2026-10-02-220909.png",
    "path": "/products/legacy-blob/33-f823d1f7799c.png",
    "sha256": "f823d1f7799c67ed09f6d6f566668c4c2b7a0d01f1f7e64d270d8df9576d5314",
    "bytes": 661069,
    "width": 665,
    "height": 666,
    "mime": "image/png"
  },
  "34": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790960227898-Screenshot-2026-10-02-220857.png",
    "path": "/products/legacy-blob/34-aece3e8d567f.png",
    "sha256": "aece3e8d567f807282f28b3fe3ad001a83141417776cba5f1f3ba693e3001405",
    "bytes": 613023,
    "width": 441,
    "height": 682,
    "mime": "image/png"
  },
  "35": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790960367339-Screenshot-2026-10-02-220845.png",
    "path": "/products/legacy-blob/35-0815fbc1cbe6.png",
    "sha256": "0815fbc1cbe61046bdaeb38feefac5d8365f0eb3b8d9d3631814ad120e3ebc5b",
    "bytes": 553186,
    "width": 466,
    "height": 680,
    "mime": "image/png"
  },
  "37": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790960534545-Screenshot-2026-10-02-220820.png",
    "path": "/products/legacy-blob/37-721096190b16.png",
    "sha256": "721096190b163567bb6e428e7b0a4d9c6903b818700a8d3e4c2cb4615ddd8039",
    "bytes": 577403,
    "width": 432,
    "height": 673,
    "mime": "image/png"
  },
  "39": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790960677724-Screenshot-2026-10-02-220149.png",
    "path": "/products/legacy-blob/39-1c9a2e6c46be.png",
    "sha256": "1c9a2e6c46be2d2627857a6b986813ab714dcfdb6c224544544e288536d644aa",
    "bytes": 240622,
    "width": 450,
    "height": 452,
    "mime": "image/png"
  },
  "40": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790960880017-Screenshot-2026-10-02-220135.png",
    "path": "/products/legacy-blob/40-3ef1f6b6b2aa.png",
    "sha256": "3ef1f6b6b2aaebd6615d8a3bc7fe52587b69574d08b0b61bbd06e80f1ecbc36e",
    "bytes": 634296,
    "width": 470,
    "height": 668,
    "mime": "image/png"
  },
  "41": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790960977779-Screenshot-2026-10-02-220125.png",
    "path": "/products/legacy-blob/41-6e8d58b059b2.png",
    "sha256": "6e8d58b059b21ece007d01636f9d51186dbe56452b552c9c15b6a9d395b3767f",
    "bytes": 342069,
    "width": 378,
    "height": 677,
    "mime": "image/png"
  },
  "42": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790961051379-Screenshot-2026-10-02-220039.png",
    "path": "/products/legacy-blob/42-9d3d43e9d98a.png",
    "sha256": "9d3d43e9d98ab03d2b0b200703d178da563b66749faf729a28cd0ca7a5265162",
    "bytes": 602650,
    "width": 515,
    "height": 680,
    "mime": "image/png"
  },
  "43": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790961280710-Screenshot-2026-10-02-220028.png",
    "path": "/products/legacy-blob/43-48ac5cbf89b9.png",
    "sha256": "48ac5cbf89b90855a886cf4f21ddee58e96235ed11a2a72dffe989f5e2d0d2a4",
    "bytes": 461574,
    "width": 385,
    "height": 681,
    "mime": "image/png"
  },
  "44": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790961364631-Screenshot-2026-10-02-220014.png",
    "path": "/products/legacy-blob/44-1c9be5cbfdd9.png",
    "sha256": "1c9be5cbfdd91d8041ec484f94f913cc70de5dd99d3ccc9e30aa9e79299be779",
    "bytes": 819343,
    "width": 907,
    "height": 681,
    "mime": "image/png"
  },
  "45": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790961467864-Screenshot-2026-10-02-220004.png",
    "path": "/products/legacy-blob/45-82a60618f536.png",
    "sha256": "82a60618f53692423db445188cb2edd7d7ef77eb13ef408920d889555ad79f87",
    "bytes": 280908,
    "width": 385,
    "height": 591,
    "mime": "image/png"
  },
  "46": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790961545335-Screenshot-2026-10-02-215952.png",
    "path": "/products/legacy-blob/46-bb89782f7af8.png",
    "sha256": "bb89782f7af884743872d469ae2b604291c1581902c9556d74095c29b2e056f9",
    "bytes": 396531,
    "width": 611,
    "height": 610,
    "mime": "image/png"
  },
  "47": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790961619421-Screenshot-2026-10-02-215907.png",
    "path": "/products/legacy-blob/47-56a0d31dcbbe.png",
    "sha256": "56a0d31dcbbefd5003a08b1e1ed4e28c5d1a88b3b731d07d41954d3770c0ad01",
    "bytes": 363227,
    "width": 385,
    "height": 681,
    "mime": "image/png"
  },
  "48": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790961714673-Screenshot-2026-10-02-215845.png",
    "path": "/products/legacy-blob/48-d4993e3d57c5.png",
    "sha256": "d4993e3d57c59b06b01420992dfc2f6fd144dfe081d9a98744734710931683a0",
    "bytes": 340677,
    "width": 360,
    "height": 642,
    "mime": "image/png"
  },
  "49": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790962045757-WhatsApp-Image-2026-09-28-at-12.52.31-PM.jpeg",
    "path": "/products/legacy-blob/49-f22b745e729c.jpg",
    "sha256": "f22b745e729c676864c7aa98a94c4642ba9721c7f5acb45caa76435c76de0c65",
    "bytes": 146400,
    "width": 899,
    "height": 1599,
    "mime": "image/jpeg"
  },
  "50": {
    "source": "https://x9uetgt5sjp0nmjw.public.blob.vercel-storage.com/products/1790962179523-WhatsApp-Image-2026-10-02-at-9.41.38-PM.jpeg",
    "path": "/products/legacy-blob/50-b5e97e4d8799.jpg",
    "sha256": "b5e97e4d87990c751eb59a8b741e825e7b5c0e6701693e6928c573849a1afe71",
    "bytes": 197630,
    "width": 1080,
    "height": 1079,
    "mime": "image/jpeg"
  }
};

export function resolveLegacyBlobImage(id: number | string, image: string): string {
  if (process.env.NEXT_PUBLIC_USE_BUNDLED_LEGACY_BLOB_ASSETS !== "true") return image;
  // Cart and wishlist IDs may be canonically stringified numbers.
  const numericId = typeof id === "number" ? id : Number(id);
  if (!Number.isSafeInteger(numericId) || numericId <= 0 || (typeof id === "string" && String(numericId) !== id)) return image;
  const asset = LEGACY_BLOB_ASSETS[numericId];
  return asset && asset.source === image ? asset.path : image;
}

// Only call on public reads, never on repository or mutation inputs.
export function withBundledProductImage(product: Product): Product {
  const image = resolveLegacyBlobImage(product.id, product.image);
  return image === product.image ? product : { ...product, image };
}
