import { getDiwaliDiscount } from "./diwaliOffer";
import { getShippingCharge } from "./shipping";

type OrderProduct = { id: string | number; name: string; price: number };
type OrderItem = OrderProduct & { quantity: number };

export function buildProductWhatsAppOrderMessage(
  product: OrderProduct,
  cartItems: readonly OrderItem[],
  now = new Date()
): string {
  const items = cartItems.some((item) => String(item.id) === String(product.id))
    ? cartItems
    : [...cartItems, { ...product, quantity: 1 }];
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = getShippingCharge(subtotal);
  const discount = getDiwaliDiscount(subtotal, now);
  const money = (price: number) => `₹${price.toLocaleString("en-IN")}`;

  return [
    "Hello, I would like to order the following items:",
    ...items.map((item) => `- ${item.name} (ID: ${item.id}) x ${item.quantity} — ${money(item.price * item.quantity)}`),
    `Product subtotal: ${money(subtotal)}`,
    `Shipping: ${shipping === 0 ? "Free (subject to delivery availability)" : money(shipping)}`,
    ...(discount > 0 ? [`Discount: -${money(discount)}`] : []),
    `Estimated total: ${money(subtotal + shipping - discount)}`,
    "Please confirm product availability, delivery to my PIN code, and the final total.",
  ].join("\n");
}
