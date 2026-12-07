import { NextResponse } from "next/server";
import { requireAdmin } from "@/src/lib/requireAdmin";
import { logError } from "@/src/lib/logger";
import { getProducts } from "@/src/services/productService";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    return NextResponse.json(await getProducts(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    logError(error, { route: "/api/admin/products GET" });
    return NextResponse.json(
      { error: "Products service unavailable" },
      { status: 503 }
    );
  }
}
