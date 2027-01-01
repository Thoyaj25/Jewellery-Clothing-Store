import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { buildStoreWhatsAppUrl } from "@/src/lib/storeWhatsApp";
import CustomerReviewForm from "./CustomerReviewForm";

export const metadata: Metadata = {
  title: "Customer Feedback",
  description:
    "Visit the Ultimate Collections customer feedback page for jewellery, handbags and Indian fashion orders.",
  alternates: { canonical: "/reviews" },
};

export default async function ReviewsPage() {
  // Read the production feature flag at request time, just like the API.
  // Otherwise a static build can freeze the disabled placeholder even after
  // the flag is enabled in the runtime environment.
  await connection();
  const enabled =
    process.env.NODE_ENV !== "production" ||
    process.env.CUSTOMER_REVIEWS_ENABLED === "true";

  if (!enabled) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-black px-4 text-white">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-semibold text-amber-300">
            Share Your Experience
          </h1>
          <p className="mt-4 text-zinc-300">
            We welcome your feedback. Online review submissions are temporarily unavailable, but you can share your experience with us privately on WhatsApp.
          </p>
          <a
            href={buildStoreWhatsAppUrl("Hello Ultimate Collections, I would like to share feedback about my purchase.")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-block rounded-lg bg-amber-500 px-4 py-3 font-semibold text-black"
          >
            Share feedback on WhatsApp
          </a>
          <br />
          <Link
            href="/"
            className="mt-6 inline-block text-amber-300 underline"
          >
            Continue Shopping
          </Link>
        </div>
      </section>
    );
  }

  return <CustomerReviewForm />;
}
