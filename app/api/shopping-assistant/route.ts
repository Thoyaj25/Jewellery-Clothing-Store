import { getProducts } from "@/src/lib/getProducts";
import { findShoppingProducts, parseFinderFilters } from "@/src/lib/shoppingFinder";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const filters = parseFinderFilters(new URL(request.url).searchParams);
  if (!filters) return Response.json({ error: "Invalid options" }, { status: 400 });

  try {
    const products = await getProducts();
    return Response.json(
      { products: findShoppingProducts(products, filters) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ error: "Product search unavailable" }, { status: 503 });
  }
}
