import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative flex min-h-[480px] items-center justify-center overflow-hidden py-16 md:min-h-[520px] md:py-20 bg-gradient-to-br from-black via-amber-950/5 to-black">
      {/* Lightweight champagne-gold ambient lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 85% 15%, rgba(197,164,109,0.10), transparent 45%), radial-gradient(ellipse at 15% 85%, rgba(197,164,109,0.05), transparent 40%)",
        }}
      />

      {/* Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center gap-7 px-8 text-center sm:px-6 md:gap-9">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-amber-400 sm:text-sm">
          ✦ Timeless Indian Fashion
        </p>

        <h1 className="flex flex-col gap-2 font-serif">
          <span className="block text-5xl font-light tracking-tight text-white md:text-7xl">
            Elegant Jewellery
          </span>
          <span className="block text-5xl font-light tracking-tight text-amber-500 md:text-7xl">
            & Indian Fashion
          </span>
        </h1>

        <p className="mx-auto max-w-2xl text-lg font-light leading-relaxed text-gray-300 md:text-xl">
          Discover our premium collection of handcrafted jewellery and exquisite clothing for every occasion
        </p>

        <p className="text-sm text-amber-200">₹100 shipping below ₹2,000 · Free shipping from ₹2,000, subject to delivery availability</p>

        <div className="flex flex-wrap items-center justify-center gap-5">
          <Link
            href="#collections"
            className="inline-flex min-w-44 items-center justify-center rounded-full bg-gradient-to-r from-amber-600 to-amber-500 px-8 py-4 font-semibold text-black shadow-lg transition-all duration-300 hover:from-amber-500 hover:to-amber-400 hover:shadow-amber-600/50 hover:shadow-2xl"
          >
            Explore Collection
          </Link>

          <Link
            href="/about"
            className="inline-flex min-w-44 items-center justify-center rounded-full border border-amber-600 px-8 py-4 font-semibold text-amber-600 transition-all duration-300 hover:bg-amber-600/10"
          >
            Learn More
          </Link>
        </div>
      </div>
    </section>
  );
}
