import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "About Ultimate Collections", description: "Meet the founder and discover our jewellery and Indian fashion collections.", alternates: { canonical: "/about" } };

export default function AboutPage() {
  return <article className="mx-auto max-w-3xl space-y-6 px-5 py-12 text-zinc-200">
    <h1 className="font-serif text-4xl text-amber-300">About Ultimate Collections</h1>
    <p>Ultimate Collections is an online jewellery and Indian fashion store based in Venkatagirikota, Andhra Pradesh, founded by Durga Prasad.</p>
    <p>Our collection includes imitation jewellery, handbags, sarees, clothing and accessories. Browse at your own pace and contact us for product details, availability and delivery to your PIN code.</p>
    <p>We review each order request and confirm stock, shipping and payment arrangements through WhatsApp before accepting it.</p>
    <nav className="flex flex-wrap gap-5 text-amber-300"><Link href="/products">Browse collections</Link><Link href="/faq">Frequently asked questions</Link><Link href="/contact">Contact us</Link></nav>
  </article>;
}
