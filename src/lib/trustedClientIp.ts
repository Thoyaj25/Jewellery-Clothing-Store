import { isIP } from "node:net";
import { getContext } from "@netlify/functions";

type HostEnvironment = { TRUSTED_IP_PROVIDER?: string; VERCEL?: string };

function validIp(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const ip = value.trim();
  return isIP(ip) ? ip : null;
}

// Trust platform metadata, not caller-supplied forwarding headers. The
// configured provider is a server-only deployment variable. Vercel's own
// runtime indicator is required before using its dedicated trusted header.
export function getTrustedClientIp(
  request: Pick<Request, "headers">,
  env: HostEnvironment = { TRUSTED_IP_PROVIDER: process.env.TRUSTED_IP_PROVIDER, VERCEL: process.env.VERCEL },
  readNetlifyIp: () => unknown = () => getContext().ip,
): string | null {
  const provider = env.TRUSTED_IP_PROVIDER ?? (env.VERCEL === "1" ? "vercel" : undefined);
  if (provider === "vercel" && env.VERCEL === "1") {
    return validIp(request.headers.get("x-vercel-forwarded-for"));
  }
  if (provider === "netlify" && env.VERCEL !== "1") {
    try {
      return validIp(readNetlifyIp());
    } catch {
      return null;
    }
  }
  return null;
}
