import type { Product } from "@/src/types/product";
import { withBundledProductImage } from "@/src/lib/legacyBlobAssets";
import { getVisibleProducts as getVisibleProductsFromService } from "@/src/services/productService";

// Keep this legacy listing copy accurate on the storefront and in the feed.
// Once the stored description is corrected in admin, this becomes a no-op.
function correctLegacyShippingCopy(product: Product): Product {
  if (
    product.id !== 97 ||
    product.name !== "Divine Heritage Layered Temple Haram Jewellery Set" ||
    !product.description
  ) {
    return product;
  }

  const description = product.description.replace(
    /\s+with 1540 With Free Shipping\.[ \t\r\n]*$/i,
    ".",
  );

  return description === product.description
    ? product
    : { ...product, description };
}

// Match only the previous copy so later edits in Admin take precedence.
const updatedCopy: Partial<Record<number, { name: string; original: string; description: string }>> = {
  1: {
    name: "Premium Designer Clutch",
    original: "Elegant designer clutch perfect for special occasions.",
    description: "Structured evening clutch with a silver-tone beaded front, a clasp closure and a gold-tone chain strap. Pair it with festive or wedding outfits.",
  },
  7: {
    name: "Baby Lehanga Gold",
    original: "Beautiful baby lehanga.",
    description: "A baby lehenga with a flared skirt and a colourful illustrated border. A festive outfit for family celebrations and special occasions.",
  },
  28: {
    name: "Mayuri Salwar Suit Set",
    original: "Premium cotton kurti.",
    description: "Mayuri salwar suit set for Indian fashion styling. Please confirm fabric, included pieces, measurements and available sizes with Ultimate Collections before ordering.",
  },
  34: {
    name: "Antique Matte Finish Temple Bridal Grand Jewelry Set",
    original: "A complete grand temple jewelry bridal combo set in premium matte finish",
    description: "Antique matte-finish temple-style bridal jewellery set for traditional wedding styling. Confirm the included pieces and measurements with Ultimate Collections before ordering.",
  },
  23: {
    name: "Modern CZ Fan Motif Open Cuff Bangle",
    original: "Statement Kada/Bangle, Open Cuff, CZ Accent Bangle, Modern Western/Indo-Western",
    description: "Gold-tone open cuff bangle with two fan motifs edged in clear stones. Wear this kada on its own with Indo-Western or evening outfits.",
  },
  101: {
    name: "Diamond Replica Layered Floral Necklace Set",
    original: "A delicate gold-plated layered necklace set featuring sparkling clear stones (American Diamonds or Cubic Zirconia) arranged in elegant floral and vine patterns. The image shows the set held in a hand, accompanied by matching floral drop earrings, with a text overlay indicating it is a \"Dimond replica\"",
    description: "Gold-tone layered necklace featuring clear stones in floral and vine patterns, with matching floral drop earrings.",
  },
  113: {
    name: "Coin & Stone Studded Long Haram Set",
    original: "A striking long haram necklace set displayed on a teal bust. The chain consists of overlapping gold-toned coins connected by sections of clear, red, and green stones. The centerpiece is a large, elaborate pendant featuring a deity motif surrounded by intricate stonework, accompanied by matching large stud earrings with 899 /- Plus Shipping .",
    description: "Traditional long haram with gold-tone coin links, red and green accents and a temple-style pendant. The necklace comes with matching earrings.",
  },
};

function getUpdatedCopy(product: Product) {
  const copy = updatedCopy[product.id];
  return copy?.name === product.name ? copy : undefined;
}

function applyProductCopy(product: Product): Product {
  const copy = getUpdatedCopy(product);
  return copy && product.description?.trim() === copy.original
    ? { ...product, description: copy.description }
    : product;
}

export function isGeneratedProductCopy(product: Product): boolean {
  const copy = getUpdatedCopy(product);
  return !!copy && product.description?.trim() === copy.description;
}

export async function getProducts(): Promise<Product[]> {
  const products = await getVisibleProductsFromService();
  return products.map((product) => withBundledProductImage(applyProductCopy(correctLegacyShippingCopy(product))));
}
