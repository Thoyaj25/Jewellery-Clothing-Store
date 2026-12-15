export const FREE_SHIPPING_THRESHOLD = 2000;
export const STANDARD_SHIPPING_CHARGE = 100;

export function getShippingCharge(subtotal: number): number {
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_CHARGE;
}
