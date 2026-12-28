import { STORE_ORIGIN } from "@/src/lib/storeOrigin";
import { getProducts, isGeneratedProductCopy } from "@/src/lib/getProducts";

export const dynamic = "force-dynamic";

const BASE_URL = STORE_ORIGIN;

function escapeXml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  try {
    const products = await getProducts();

    const items = products
      .filter(
        (product) =>
          product.name &&
          !/^(V1\.1 API Test Clutch|xxxxxx|V1\.2 DEALER AVAILABILITY TEST - NOT FOR SALE)$/i.test(product.name.trim()) &&
          !/not for sale|development-only product|synthetic product exclusively for/i.test(
            `${product.name} ${product.description ?? ""}`
          ) &&
          product.category.trim().toLowerCase() !== "testing" &&
          product.image &&
          Number.isFinite(Number(product.price)) &&
          Number(product.price) > 0 &&
          product.stockQuantity != null
      )
      .map((product) => {
        const link = `${BASE_URL}/product/${product.id}`;
        const image = new URL(product.image, BASE_URL).href;

        const description =
          product.description?.trim() ||
          `${product.name} from Ultimate Collections.`;

        // Merchant Center requires AI-written descriptions to identify their source.
        const descriptionXml = isGeneratedProductCopy(product)
          ? `<g:structured_description>
        <g:digital_source_type>trained_algorithmic_media</g:digital_source_type>
        <g:content>${escapeXml(description)}</g:content>
      </g:structured_description>`
          : `<g:description>${escapeXml(description)}</g:description>`;

        const availability =
          Number(product.stockQuantity) > 0
            ? "in_stock"
            : "out_of_stock";

        return `
    <item>
      <g:id>${escapeXml(product.id)}</g:id>
      <g:title>${escapeXml(product.name)}</g:title>
      ${descriptionXml}
      <g:link>${escapeXml(link)}</g:link>
      <g:image_link>${escapeXml(image)}</g:image_link>
      <g:price>${Number(product.price).toFixed(2)} INR</g:price>
      <g:availability>${availability}</g:availability>
      <g:condition>new</g:condition>
      <g:product_type>${escapeXml(product.category)}</g:product_type>
    </item>`;
      })
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Ultimate Collections</title>
    <link>${BASE_URL}</link>
    <description>Ultimate Collections Jewellery and Indian Fashion</description>
    ${items}
  </channel>
</rss>`;

    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Google Shopping feed error:", error);

    return new Response("Unable to generate product feed", {
      status: 500,
    });
  }
}
