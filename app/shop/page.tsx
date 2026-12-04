
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  Palette,
  Paintbrush,
  Shirt,
  ShoppingBag,
  Layers3,
  GlassWater,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { SHOP_CATEGORIES } from "@/lib/shop-categories";
import ProductCard from "@/app/components/ui/shop/ProductCard";
import CartButton from "@/app/components/ui/shop/CartButton";

const CATEGORY_ICONS = {
  ARTWORKS: Palette,
  ART_SUPPLIES: Paintbrush,
  CUSTOM_PIECES: Shirt,
  MERCHANDISE: ShoppingBag,
  CREATIVE_PLAY: Layers3,
  SIP_AND_PAINT: GlassWater,
};

/* SHOP PAGE */

export default async function ShopPage() {
  const products = await prisma.product.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      price: true,
      category: true,
      imageUrl: true,
      images: true,
      stock: true,
      featured: true,
    },
  });

  const featuredProducts = products
    .filter((product) => product.featured)
    .slice(0, 4);

  const displayProducts =
    featuredProducts.length > 0
      ? featuredProducts
      : products.slice(0, 4);

  const displayProductIds = new Set(
    displayProducts.map((product) => product.id),
  );

  const remainingProducts = products.filter(
    (product) => !displayProductIds.has(product.id),
  );

  return (
    <main className="min-h-screen bg-[#F7F3EA] text-[#07111F]">

      {/* SHOP HEADER */}

      <header className="sticky top-0 z-40 border-b border-[#07111F]/10 bg-[#F7F3EA]/95 backdrop-blur-xl">

        <div className="mx-auto flex min-h-[78px] max-w-[1500px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-14 xl:px-20">

          <Link href="/" aria-label="The Creative Explorer home" className="group flex shrink-0 items-center gap-4">

            <div className="font-bebit text-[40px] leading-none tracking-[-0.06em] sm:text-[46px]">
              <span className="text-[#EAC435]">T</span>
              <span className="text-[#03CEA4]">C</span>
              <span className="text-[#FB4D3D]">E</span>
            </div>

            <span className="hidden h-8 w-px bg-[#07111F]/15 sm:block" />

            <div className="hidden text-[9px] font-semibold uppercase leading-[1.5] tracking-[0.15em] sm:block">
              The Creative
              <span className="block">Explorer</span>
            </div>

          </Link>

          <div className="hidden items-center gap-3 md:flex">
            <span className="size-1.5 rounded-full bg-[#03CEA4]" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#07111F]/55">
              The Creative Explorer / Shop
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">

            <Link href="/" className="group hidden items-center gap-2 text-xs font-medium text-[#07111F]/60 transition-colors hover:text-[#07111F] sm:inline-flex">
              <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-1" />
              Back to TCE
            </Link>

            <CartButton theme="light" />

          </div>

        </div>

        {/* CATEGORY NAVIGATION */}

        <nav aria-label="Shop categories" className="border-t border-[#07111F]/[0.07]">

          <div className="mx-auto flex max-w-[1500px] items-center gap-2 overflow-x-auto px-5 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-8 lg:px-14 xl:px-20">

            <Link href="/shop" aria-current="page" className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-full bg-[#07111F] px-5 text-[11px] font-medium text-white">

              <span className="size-1.5 rounded-full bg-[#EAC435]" />
              All

            </Link>

            {SHOP_CATEGORIES.map((category) => (
              <Link
                key={category.value}
                href={`/shop/category/${category.slug}`}
                className="group inline-flex min-h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-transparent px-4 text-[11px] font-medium text-[#07111F]/60 transition-colors hover:border-[#07111F]/15 hover:text-[#07111F] sm:px-5"
              >

                <span className="size-1.5 rounded-full" style={{ backgroundColor: category.accent }} />

                {category.name}

              </Link>
            ))}

          </div>

        </nav>

      </header>

      {/* FEATURED PRODUCTS */}

      <section id="featured" className="relative scroll-mt-40">

        <div className="mx-auto max-w-[1500px] px-5 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-16 lg:px-14 lg:pt-20 xl:px-20">

          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#07111F]/10 pb-7 sm:pb-9">

            <div>

              <div className="flex items-center gap-3">

                <span className="size-2 rounded-full bg-[#EAC435]" />

                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#07111F]/55">
                  Selected by TCE
                </p>

              </div>

              <h1 className="mt-5 font-abril text-[clamp(3rem,6vw,6rem)] font-normal leading-[1.02] tracking-[-0.055em]">
                Featured <span className="text-[#345995]">pieces.</span>
              </h1>

            </div>

            <span className="pb-1 text-xs font-medium text-[#07111F]/50">
              {displayProducts.length} {displayProducts.length === 1 ? "piece" : "pieces"}
            </span>

          </div>

          {displayProducts.length > 0 ? (

            <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:mt-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4 xl:gap-x-8">

              {displayProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  variant="compact"
                  theme="light"
                />
              ))}

            </div>

          ) : (

            <EmptyCollection />

          )}

        </div>

      </section>

      {/* SHOP BY CATEGORY */}

      <section className="relative overflow-hidden border-y border-[#07111F]/10 bg-[#EEE8DB]">

        <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 size-[500px] rounded-full border border-[#07111F]/[0.045]" />

        <div className="relative mx-auto max-w-[1500px] px-5 py-16 sm:px-8 sm:py-24 lg:px-14 lg:py-28 xl:px-20">

          <div className="mb-10 flex flex-wrap items-end justify-between gap-6 sm:mb-14">

            <div>

              <div className="flex items-center gap-3">

                <span className="h-px w-7 bg-[#03A884]" />

                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#037D64]">
                  Explore the collection
                </p>

              </div>

              <h2 className="mt-5 font-abril text-[clamp(2.8rem,5.5vw,5.5rem)] font-normal leading-[1.02] tracking-[-0.055em]">
                Shop your
                <span className="block text-[#07111F]/45">creative world.</span>
              </h2>

            </div>

            <span className="text-xs font-medium text-[#07111F]/50">
              {SHOP_CATEGORIES.length} collections
            </span>

          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-5">

            {SHOP_CATEGORIES.map((category) => (
              <CategoryCard
                key={category.value}
                category={category}
                productCount={products.filter((product) => product.category === category.value).length}
              />
            ))}

          </div>

        </div>

      </section>

      {/* REMAINING PRODUCTS */}

      {remainingProducts.length > 0 && (

        <section id="all-products" className="scroll-mt-40">

          <div className="mx-auto max-w-[1500px] px-5 py-16 sm:px-8 sm:py-24 lg:px-14 lg:py-28 xl:px-20">

            <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#07111F]/10 pb-7 sm:pb-9">

              <div>

                <div className="flex items-center gap-3">

                  <span className="size-2 rounded-full bg-[#CA1551]" />

                  <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#07111F]/55">
                    The Collection
                  </p>

                </div>

                <h2 className="mt-5 font-abril text-[clamp(2.8rem,5.5vw,5.5rem)] font-normal leading-[1.02] tracking-[-0.055em]">
                  Keep <span className="text-[#CA1551]">exploring.</span>
                </h2>

              </div>

              <p className="pb-1 text-xs font-medium text-[#07111F]/50">
                {remainingProducts.length} {remainingProducts.length === 1 ? "piece" : "pieces"}
              </p>

            </div>

            <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:mt-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4 xl:gap-x-8">

              {remainingProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  variant="compact"
                  theme="light"
                />
              ))}

            </div>

          </div>

        </section>

      )}

      {/* SHOP PHILOSOPHY */}

      <section className={`px-5 pb-16 sm:px-8 sm:pb-24 lg:px-14 lg:pb-28 xl:px-20 ${remainingProducts.length === 0 ? "pt-16 sm:pt-24" : ""}`}>

        <div className="relative isolate mx-auto max-w-[1500px] overflow-hidden rounded-[1.5rem] bg-[#07111F] px-6 py-12 text-white sm:rounded-[2rem] sm:px-10 sm:py-16 lg:px-14 lg:py-20">

          {/* ABSTRACT COMPOSITION */}

          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.035]" style={{ backgroundImage: "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)", backgroundSize: "55px 55px" }} />

          <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-28 size-[420px] rounded-full border border-white/10" />

          <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 size-[260px] rounded-full border border-white/[0.07]" />

          <div aria-hidden="true" className="pointer-events-none absolute right-16 top-12 size-32 rotate-12 border border-[#EAC435]/25" />

          <span aria-hidden="true" className="pointer-events-none absolute right-[18%] top-[32%] size-3 rounded-full bg-[#03CEA4]" />

          <span aria-hidden="true" className="pointer-events-none absolute bottom-16 right-12 size-2 rounded-full bg-[#FB4D3D]" />

          <div className="relative">

            <div className="flex items-center gap-3">

              <span className="size-2 rounded-full bg-[#03CEA4]" />

              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#03CEA4]">
                The Creative Explorer
              </p>

            </div>

            <div className="mt-7 grid items-end gap-10 lg:grid-cols-[1fr_auto]">

              <h2 className="max-w-4xl font-abril text-[clamp(2.5rem,4.7vw,5rem)] font-normal leading-[1.08] tracking-[-0.045em]">

                Creativity isn&apos;t something you simply observe.

                <span className="mt-2 block text-white/45">
                  It&apos;s something you live.
                </span>

              </h2>

              <Link href="/contact" className="group inline-flex min-h-12 w-fit items-center gap-5 rounded-full bg-[#EAC435] px-6 text-xs font-semibold text-[#07111F] transition-colors duration-300 hover:bg-[#03CEA4]">

                Create with TCE

                <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />

              </Link>

            </div>

          </div>

        </div>

      </section>

      {/* SHOP FOOTER */}

      <footer className="border-t border-[#07111F]/10">

        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-5 px-5 py-7 sm:px-8 lg:px-14 xl:px-20">

          <div className="flex items-center gap-3">

            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#EAC435]" />
              <span className="size-2 rounded-full bg-[#03CEA4]" />
              <span className="size-2 rounded-full bg-[#FB4D3D]" />
            </div>

            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#07111F]/50">
              Explore. Create. Collect.
            </span>

          </div>

          <Link href="/" className="group inline-flex items-center gap-3 text-xs font-medium transition-colors hover:text-[#345995]">

            Back to TCE

            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />

          </Link>

        </div>

      </footer>

    </main>
  );
}

/* CATEGORY CARD */

function CategoryCard({
  category,
  productCount,
}: {
  category: (typeof SHOP_CATEGORIES)[number];
  productCount: number;
}) {
  const Icon = CATEGORY_ICONS[category.value];

  return (
    <Link
      href={`/shop/category/${category.slug}`}
      className="group relative flex min-h-[265px] flex-col overflow-hidden rounded-[1.3rem] border border-[#07111F]/[0.07] bg-[#F7F3EA] p-6 transition-all duration-500 hover:border-[#07111F]/20 hover:shadow-[0_12px_35px_rgba(7,17,31,0.045)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#345995] sm:p-7 lg:min-h-[300px] lg:p-8"
    >

      {/* CATEGORY ACCENT */}

      <div className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100" style={{ backgroundColor: category.accent }} />

      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 size-40 rounded-full border border-[#07111F]/[0.055] transition-transform duration-700 group-hover:scale-125" />

      <div aria-hidden="true" className="pointer-events-none absolute -right-5 -top-7 size-28 rounded-full border border-[#07111F]/[0.045]" />

      {/* CATEGORY HEADER */}

      <div className="relative flex items-center justify-between gap-4">

        <span className="grid size-12 place-items-center rounded-xl border transition-transform duration-500 motion-safe:group-hover:-rotate-6" style={{ backgroundColor: `${category.accent}15`, borderColor: `${category.accent}35` }}>

          <Icon className="size-5 text-[#07111F]" strokeWidth={1.5} />

        </span>

        <span className="flex items-center gap-2 text-[10px] font-medium text-[#07111F]/50">

          <span className="size-1.5 rounded-full" style={{ backgroundColor: category.accent }} />

          {productCount} {productCount === 1 ? "piece" : "pieces"}

        </span>

      </div>

      {/* CATEGORY CONTENT */}

      <div className="relative mt-7 flex flex-1 flex-col">

        <h3 className="font-abril text-[clamp(1.9rem,2.8vw,3rem)] font-normal leading-[1.05] tracking-[-0.045em] transition-colors duration-300 group-hover:text-[#345995]">

          {category.name}

        </h3>

        <p className="mt-3 max-w-[310px] text-xs leading-6 text-[#07111F]/60 sm:text-[13px]">

          {category.description}

        </p>

        <div className="mt-auto pt-6">

          <div className="flex items-center justify-between border-t border-[#07111F]/10 pt-4">

            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#07111F]/55 transition-colors group-hover:text-[#07111F]">
              Explore
            </span>

            <span className="grid size-10 place-items-center rounded-full border border-[#07111F]/15 transition-colors duration-300 group-hover:border-[#07111F] group-hover:bg-[#07111F] group-hover:text-white">

              <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />

            </span>

          </div>

        </div>

      </div>

    </Link>
  );
}

/* EMPTY COLLECTION */

function EmptyCollection() {
  return (
    <div className="mt-10 flex min-h-[340px] flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-[#07111F]/15 bg-[#EEE8DB]/50 px-6 py-12 text-center">

      <div className="relative grid size-24 place-items-center">

        <div className="absolute inset-0 rounded-full border border-[#07111F]/10" />

        <span className="absolute right-1 top-1 size-3 rounded-full bg-[#EAC435]" />

        <span className="absolute bottom-2 left-1 size-2 rounded-full bg-[#03CEA4]" />

        <span className="grid size-16 place-items-center rounded-full bg-[#F7F3EA]">

          <ShoppingBag className="size-7" strokeWidth={1.3} />

        </span>

      </div>

      <h3 className="mt-7 font-abril text-3xl font-normal tracking-[-0.035em]">
        Something is taking shape.
      </h3>

      <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-[#07111F]/55">
        New pieces and creative objects will be introduced to the TCE collection soon.
      </p>

    </div>
  );
}
