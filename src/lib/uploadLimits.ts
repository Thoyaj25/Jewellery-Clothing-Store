// Netlify Functions binary requests have a lower effective ceiling once
// multipart and base64 overhead are included. Keep a conservative 4 MiB cap.
export const NETLIFY_IMAGE_UPLOAD_MAX_BYTES = 4 * 1024 * 1024;
const NETLIFY_LIMIT_MESSAGE = "Image must be 4 MiB or smaller.";

type UploadLimit = { maxBytes: number; message: string };
type UploadEnvironment = {
  VERCEL?: string;
  TRUSTED_IP_PROVIDER?: string;
  NEXT_PUBLIC_UPLOAD_MAX_BYTES?: string;
};

function configuredNetlifyLimit(value: string | undefined): boolean {
  return value === String(NETLIFY_IMAGE_UPLOAD_MAX_BYTES);
}

// This public, non-secret build flag is configured only for Netlify builds.
// Preserve the existing 5 MiB client behavior on the default/Vercel path.
export function clientImageUploadLimit(
  configured = process.env.NEXT_PUBLIC_UPLOAD_MAX_BYTES,
): UploadLimit {
  return configuredNetlifyLimit(configured)
    ? { maxBytes: NETLIFY_IMAGE_UPLOAD_MAX_BYTES, message: NETLIFY_LIMIT_MESSAGE }
    : { maxBytes: 5 * 1024 * 1024, message: "Image must be 5 MB or smaller." };
}

// A known Netlify deployment uses the cap even if a client bypasses validation.
// The matching build flag is a conservative fallback; explicit Vercel remains
// unchanged. These values configure upload behavior, not access authorization.
export function isNetlifyUploadDeployment(env: UploadEnvironment = {
  VERCEL: process.env.VERCEL,
  TRUSTED_IP_PROVIDER: process.env.TRUSTED_IP_PROVIDER,
  NEXT_PUBLIC_UPLOAD_MAX_BYTES: process.env.NEXT_PUBLIC_UPLOAD_MAX_BYTES,
}): boolean {
  return env.VERCEL !== "1" && (
    env.TRUSTED_IP_PROVIDER === "netlify" ||
    configuredNetlifyLimit(env.NEXT_PUBLIC_UPLOAD_MAX_BYTES)
  );
}

export function serverImageUploadLimit(env?: UploadEnvironment): UploadLimit {
  return isNetlifyUploadDeployment(env)
    ? { maxBytes: NETLIFY_IMAGE_UPLOAD_MAX_BYTES, message: NETLIFY_LIMIT_MESSAGE }
    : { maxBytes: 10 * 1024 * 1024, message: "Image must be smaller than 10MB" };
}
