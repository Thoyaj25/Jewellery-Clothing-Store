import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Frequently Asked Questions", description: "Read our shipping, delivery, order, payment, sizing and return information.", alternates: { canonical: "/faq" } };
const questions = [
  ["How do I order?", "Add products to your cart and send an order request at checkout. We confirm stock, delivery and payment details on WhatsApp."],
  ["What are the shipping charges?", "₹100 below ₹2,000. Free shipping from ₹2,000, subject to confirmed delivery serviceability."],
  ["When will my order arrive?", "We confirm the delivery estimate after checking the product and courier availability for your PIN code."],
  ["Which payment methods are accepted?", "Online payment is not enabled. Please wait for our confirmation of available payment options before paying."],
  ["How do I confirm size or colour?", "Send us the product link and your preferred colour or measurements. We will confirm available options before accepting your order."],
  ["What if my item is damaged or incorrect?", "Please contact us promptly, preferably within 48 hours of delivery. This does not limit your statutory rights. See our returns policy for details."],
];
export default function FAQPage() {
  return <article className="mx-auto max-w-3xl space-y-5 px-5 py-12"><h1 className="font-serif text-4xl text-amber-300">Frequently Asked Questions</h1>
    {questions.map(([q, a]) => <details key={q} className="rounded-lg border border-zinc-800 p-4"><summary className="cursor-pointer font-semibold text-amber-200">{q}</summary><p className="mt-3 leading-relaxed text-zinc-300">{a}</p></details>)}
    <nav className="flex flex-wrap gap-4 text-amber-300"><Link href="/shipping-policy">Shipping policy</Link><Link href="/returns-refunds">Returns policy</Link><Link href="/contact">Contact us</Link></nav>
  </article>;
}
