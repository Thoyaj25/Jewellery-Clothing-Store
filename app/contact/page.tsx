import { STORE_WHATSAPP_DISPLAY, STORE_TELEPHONE_URI, buildStoreWhatsAppUrl } from "@/src/lib/storeWhatsApp";
import type { Metadata } from "next";
import ContactEnquiryForm from "@/app/components/ContactEnquiryForm";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact Ultimate Collections for help with product enquiries, orders and delivery. Find our contact details or send us a message.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-zinc-950 to-black py-16 px-6">
      <div className="max-w-6xl mx-auto">
        {/* Heading */}
        <div className="text-center mb-14">
          <h1 className="text-5xl font-light text-white mb-4">
            Contact Us
          </h1>

          <p className="text-zinc-400 text-lg">
            We&apos;d love to hear from you. Reach out for enquiries, orders, or
            product information.
          </p>
        </div>

        {/* Contact Card */}
        <div className="bg-zinc-900/80 backdrop-blur-lg border border-amber-600/20 rounded-3xl shadow-2xl overflow-hidden md:grid md:grid-cols-2">
          {/* Left Side */}
          <div className="p-8 bg-gradient-to-b from-zinc-900 to-black border-b md:border-b-0 md:border-r border-amber-600/20">
            <h2 className="text-3xl text-white mb-10 font-light">
              Get In Touch
            </h2>

            <div className="space-y-8">
              {/* Store Address */}
              <div>
                <p className="text-amber-500 text-sm uppercase tracking-wider mb-2">
                  📍 Store Address
                </p>

                <p className="text-zinc-300 leading-7">
                  Ultimate Collections
                  <br />
                  5/200, KPT Street,
                  <br />
                  Venkatagirikota,
                  <br />
                  Chittoor District,
                  <br />
                  Andhra Pradesh – 517424,
                  <br />
                  India 🇮🇳
                </p>

                <a
                  href="https://www.google.com/maps/search/?api=1&query=5/200,KPT+Street,Venkatagirikota,Chittoor,Andhra+Pradesh+517424"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-4 px-5 py-2 bg-amber-600 text-black rounded-lg font-medium hover:bg-amber-500 transition"
                >
                  📍 View on Google Maps
                </a>
              </div>

              {/* Phone */}
              <div>
                <p className="text-amber-500 text-sm uppercase tracking-wider mb-2">
                  📞 Phone / WhatsApp Business
                </p>

                <a
                  href={STORE_TELEPHONE_URI}
                  className="text-zinc-300 hover:text-amber-500 transition"
                >
                  {STORE_WHATSAPP_DISPLAY}
                </a>
                <a
                  href={buildStoreWhatsAppUrl("Hello Ultimate Collections, I have a product enquiry.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 block text-emerald-300 underline underline-offset-2 hover:text-emerald-200"
                >
                  Chat on WhatsApp
                </a>
              </div>

              {/* Email */}
              <div>
                <p className="text-amber-500 text-sm uppercase tracking-wider mb-2">
                  ✉️ Email
                </p>

                <a
                  href="mailto:prasadpj509@gmail.com"
                  className="text-zinc-300 hover:text-amber-500 transition break-all"
                >
                  prasadpj509@gmail.com
                </a>
              </div>

              {/* Business Hours */}
              <div>
                <p className="text-amber-500 text-sm uppercase tracking-wider mb-2">
                  🕒 Business Hours
                </p>

                <p className="text-zinc-300">
                  Monday – Sunday
                  <br />
                  9:00 AM – 9:00 PM IST
                </p>
              </div>

              <p className="text-zinc-500 text-sm">
                Online Orders Delivered Across India 🇮🇳
              </p>
            </div>
          </div>

          {/* Right Side */}
          <div className="p-8">
            <h2 className="text-3xl text-white mb-10 font-light">
              Send an Enquiry
            </h2>

            <ContactEnquiryForm />
          </div>
        </div>

        {/* Google Maps Section */}
        <div className="mt-16">
          <h2 className="text-4xl text-white font-light text-center mb-8">
            Shop Our Online Store
          </h2>

          <div className="overflow-hidden rounded-3xl border border-amber-600/20 shadow-2xl">
            <iframe
              src="https://www.google.com/maps?q=5/200,KPT+Street,Venkatagirikota,Chittoor,Andhra+Pradesh+517424&output=embed"
              width="100%"
              height="400"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              title="Ultimate Collections Location"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
