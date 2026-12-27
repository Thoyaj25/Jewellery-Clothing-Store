import { serverImageUploadLimit } from "@/src/lib/uploadLimits";
import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { requireAdmin } from "@/src/lib/requireAdmin";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided" },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Only image files are allowed" },
        { status: 400 }
      );
    }

    const uploadLimit = serverImageUploadLimit();

    if (file.size > uploadLimit.maxBytes) {
      return NextResponse.json(
        { error: uploadLimit.message },
        { status: 400 }
      );
    }

    // The new provider is opt-in. A staged fixture must never fall back to
    // Cloudinary or another existing production integration.
    if (process.env.UC_PRODUCT_UPLOAD_PROVIDER === "neon") {
      const media = await import("@/src/lib/neonProductMedia");
      try {
        const url = await media.uploadNeonProductMedia(req, file);
        return NextResponse.json({ success: true, url });
      } catch (error) {
        if (error instanceof media.MediaInputError) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ error: "Media storage unavailable" }, { status: 503 });
      }
    }
    if (process.env.UC_MEDIA_STAGING_TEST === "true" || process.env.UC_PRODUCT_UPLOAD_PROVIDER) {
      return NextResponse.json({ error: "Media storage unavailable" }, { status: 503 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const result = await new Promise<{
      secure_url: string;
    }>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "ultimate-collections/products",
          resource_type: "image",
        },
        (error, result) => {
          if (error || !result) {
            reject(error ?? new Error("Cloudinary upload failed"));
            return;
          }

          resolve({
            secure_url: result.secure_url,
          });
        }
      );

      uploadStream.end(buffer);
    });

    return NextResponse.json({
      success: true,
      url: result.secure_url,
    });
  } catch (error) {
    console.error("IMAGE UPLOAD ERROR:", error);

    return NextResponse.json(
      {
        error: "Failed to upload image",
      },
      { status: 500 }
    );
  }
}