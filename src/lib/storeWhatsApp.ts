// Public storefront contact details. Only the explicitly approved Business number
// is ever used in a customer-facing WhatsApp URL. This prevents stale build
// configuration from silently redirecting enquiries to the owner's personal account.
export const STORE_WHATSAPP_NUMBER = "918618848949";
export const STORE_WHATSAPP_DISPLAY = "+91 86188 48949";
export const STORE_TELEPHONE_E164 = `+${STORE_WHATSAPP_NUMBER}`;
export const STORE_TELEPHONE_URI = `tel:${STORE_TELEPHONE_E164}`;

export function buildStoreWhatsAppUrl(message?: string): string {
  const url = `https://wa.me/${STORE_WHATSAPP_NUMBER}`;
  return message ? `${url}?text=${encodeURIComponent(message)}` : url;
}

// Preserve the checkout's pre-POST availability guard and fail closed if a
// stale/missing build-time configuration does not match the approved number.
export function getCheckoutWhatsAppNumber(
  configured = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP,
): string | undefined {
  return configured === STORE_WHATSAPP_NUMBER ? STORE_WHATSAPP_NUMBER : undefined;
}
