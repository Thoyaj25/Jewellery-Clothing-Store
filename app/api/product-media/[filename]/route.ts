import { MediaNotFoundError, readNeonProductMedia } from "@/src/lib/neonProductMedia";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ filename: string }> }) {
  try {
    const { filename } = await params;
    const image = await readNeonProductMedia(request, filename);
    return new Response(new Uint8Array(image.bytes), { headers: {
      "Content-Type": image.mime, "Content-Length": String(image.bytes.length),
      "Cache-Control": image.cacheControl, "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
      ...(image.staging ? { "X-Robots-Tag": "noindex, nofollow" } : {}),
    } });
  } catch (error) {
    return new Response(null, { status: error instanceof MediaNotFoundError ? 404 : 503,
      headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" } });
  }
}
