
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ShoppingBag } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { getCategoryByValue } from "@/lib/shop-categories";

const COLORS = {
  navy: "#07111f",
  green: "#03CEA4",
  yellow: "#EAC435",
  red: "#FB4D3D",
  cream: "#F5F1E9",
};

function formatPrice(priceInKobo: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(priceInKobo / 100);
}

function formatCategory(value: string) {
  return (
    getCategoryByValue(value)?.name ??
    value
      .toLowerCase()
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
}

export default async function ShopShowcase() {
  // Prefer featured products, then newest published products.
  const products = await prisma.product.findMany({
    where: {
      status: "PUBLISHED",
    },
    orderBy: [
      { featured: "desc" },
      { createdAt: "desc" },
    ],
    take: 4,
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      category: true,
      imageUrl: true,
      featured: true,
    },
  });

  return (
    <section
      id="home-shop"
      aria-labelledby="home-shop-title"
      className="relative overflow-hidden bg-[#F5F1E9] text-[#07111f]"
    >
      <div className="mx-auto max-w-[1500px] px-6 py-20 sm:px-10 lg:px-14 lg:py-28 xl:px-20">
        {/* Editorial heading */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#07111f]/10 pb-5">
          <div className="flex items-center gap-3">
            <span className="h-1.5 w-1.5 rounded-full bg-[#03CEA4]" />
            <span className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#07111f]/60">
              The Creative Explorer / Shop
            </span>
          </div>

          <span className="text-[9px] uppercase tracking-[0.2em] text-[#07111f]/35">
            Curated for creativity
          </span>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_0.65fr] lg:items-end">
          <div>
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#07111f]/45">
              Discover the collection
            </p>

            <h2
              id="home-shop-title"
              className="mt-5 max-w-3xl font-abril text-[clamp(2.9rem,5.3vw,5.4rem)] font-normal leading-[1.02] tracking-[-0.045em]"
            >
              Objects for
              <span className="block text-[#07111f]/45">
                curious minds.
              </span>
            </h2>
          </div>

          <div className="lg:justify-self-end">
            <p className="max-w-[350px] text-[13px] leading-7 text-[#07111f]/60">
              Thoughtfully selected art, tools and everyday
              inspiration for those who see creativity as
              a way of life.
            </p>

            <Link
              href="/shop"
              className="group mt-6 inline-flex items-center gap-3 border-b border-[#07111f]/25 pb-2 text-[10px] font-medium uppercase tracking-[0.18em] transition-colors hover:border-[#03CEA4]"
            >
              Explore the full collection
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>

        {/* Product collection */}
        {products.length > 0 ? (
          <div className="mt-14 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
            {products.map((product, index) => (
              <Link
                key={product.id}
                href={`/shop/${product.slug}`}
                className="group block min-w-0"
              >
                <div className="relative aspect-[4/5] overflow-hidden rounded-[1.1rem] border border-[#07111f]/[0.06] bg-[#EAE5DB]">
                  {product.imageUrl ? (
                    <Image
                      src={product.imageUrl}
                      alt={product.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.045]"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <span className="font-bebit text-3xl tracking-wide text-[#07111f]/20">
                        TCE
                      </span>
                    </div>
                  )}

                  <div className="absolute left-3 top-3 rounded-full border border-[#07111f]/[0.07] bg-[#F5F1E9]/90 px-3 py-1.5 text-[8px] uppercase tracking-[0.16em] text-[#07111f]/70 backdrop-blur-md">
                    {product.featured
                      ? "TCE Selection"
                      : `Collection ${String(index + 1).padStart(2, "0")}`}
                  </div>

                  <div className="absolute bottom-3 right-3 grid h-10 w-10 translate-y-2 place-items-center rounded-full bg-[#07111f] text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                    <ArrowUpRight className="h-4 w-4" />
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-[9px] uppercase tracking-[0.2em] text-[#07111f]/45">
                    {formatCategory(product.category)}
                  </p>

                  <div className="mt-2 flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                    <h3 className="max-w-[75%] text-[13px] font-medium leading-5 text-[#07111f] transition-colors group-hover:text-[#087F69]">
                      {product.name}
                    </h3>

                    <span className="text-[12px] font-medium text-[#07111f]/75">
                      {formatPrice(product.price)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-14 flex min-h-[250px] flex-col items-center justify-center border-y border-[#07111f]/10 text-center">
            <ShoppingBag className="h-7 w-7 text-[#07111f]/35" />

            <h3 className="mt-5 font-abril text-2xl">
              The collection is taking shape.
            </h3>

            <p className="mt-3 max-w-sm text-[13px] leading-6 text-[#07111f]/55">
              New art supplies, creative objects and experiences
              will be introduced soon.
            </p>
          </div>
        )}

        {/* Closing navigation */}
        <div className="mt-14 flex flex-col gap-6 border-t border-[#07111f]/10 pt-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-[#03CEA4]" />
            <span className="h-2 w-2 rounded-full bg-[#EAC435]" />
            <span className="h-2 w-2 rounded-full bg-[#FB4D3D]" />

            <p className="ml-2 text-[10px] uppercase tracking-[0.16em] text-[#07111f]/50">
              Explore. Create. Collect.
            </p>
          </div>

          <Link
            href="/shop"
            className="group inline-flex w-fit items-center justify-center gap-4 rounded-full bg-[#07111f] px-6 py-3.5 text-[10px] font-medium uppercase tracking-[0.16em] text-white transition-all duration-300 hover:bg-[#12312d]"
          >
            Discover the shop
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
