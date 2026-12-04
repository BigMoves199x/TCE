
"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, ShoppingBag } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ProductCard, { type ShopProduct } from "@/app/components/ui/shop/ProductCard";
import { SHOP_CATEGORIES, getCategoryByValue } from "@/lib/shop-categories";

gsap.registerPlugin(ScrollTrigger);

type ShopShowcaseClientProps = {
  products: ShopProduct[];
};

const INITIAL_PRODUCT_LIMIT = 4;
const LOAD_MORE_COUNT = 4;

export default function ShopShowcaseClient({
  products,
}: ShopShowcaseClientProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const hasEnteredRef = useRef(false);

  const [activeCategory, setActiveCategory] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(INITIAL_PRODUCT_LIMIT);

  const filteredProducts = useMemo(() => {
    if (activeCategory === "ALL") return products;

    return products.filter(
      (product) => product.category === activeCategory,
    );
  }, [products, activeCategory]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);

  const selectedCategory = getCategoryByValue(activeCategory);

  const hasMoreProducts = filteredProducts.length > visibleCount;

  const collectionHref = selectedCategory
    ? `/shop/category/${selectedCategory.slug}`
    : "/shop";

  /* SECTION ENTRANCE ANIMATION */

  useLayoutEffect(() => {
    const section = sectionRef.current;

    if (!section) return;

    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const words = gsap.utils.toArray<HTMLElement>("[data-shop-word]", section);
      const reveals = gsap.utils.toArray<HTMLElement>("[data-shop-reveal]", section);

      let entrance: gsap.core.Timeline | null = null;

      function revealSection(returning = false) {
        entrance?.kill();

        hasEnteredRef.current = true;

        entrance = gsap.timeline({
          defaults: {
            ease: "power4.out",
          },
        });

        entrance.fromTo(
          words,
          {
            yPercent: returning ? -110 : 110,
            rotation: returning ? -2 : 2,
            autoAlpha: 0,
          },
          {
            yPercent: 0,
            rotation: 0,
            autoAlpha: 1,
            duration: 1.05,
            stagger: 0.09,
          },
          0,
        );

        entrance.fromTo(
          reveals,
          {
            y: returning ? -18 : 18,
            autoAlpha: 0,
          },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.75,
            stagger: 0.075,
          },
          0.15,
        );
      }

      const trigger = ScrollTrigger.create({
        trigger: section,
        start: "top 85%",
        end: "bottom 15%",

        onEnter: () => revealSection(false),

        onEnterBack: () => revealSection(true),
      });

      return () => {
        entrance?.kill();
        trigger.kill();

        gsap.set([...words, ...reveals], {
          clearProps: "transform,opacity,visibility",
        });

        hasEnteredRef.current = false;
      };
    });

    return () => media.revert();
  }, []);

  /* PRODUCT GRID ANIMATION */

  useLayoutEffect(() => {
    const grid = gridRef.current;

    if (!grid) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const context = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(
        "[data-shop-card]",
        grid,
      );

      if (!cards.length) return;

      if (hasEnteredRef.current) {
        gsap.fromTo(
          cards,
          {
            y: 24,
            autoAlpha: 0,
          },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.65,
            stagger: 0.065,
            ease: "power3.out",
            clearProps: "transform,opacity,visibility",
          },
        );
      } else {
        gsap.fromTo(
          cards,
          {
            y: 32,
            autoAlpha: 0,
          },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.85,
            stagger: 0.1,
            ease: "power3.out",
            clearProps: "transform,opacity,visibility",

            scrollTrigger: {
              trigger: grid,
              start: "top 90%",
              once: true,
            },
          },
        );
      }
    }, grid);

    return () => context.revert();
  }, [activeCategory, visibleCount, products]);

  function handleCategoryChange(category: string) {
    if (category === activeCategory) return;

    setActiveCategory(category);
    setVisibleCount(INITIAL_PRODUCT_LIMIT);
  }

  return (
    <section
      ref={sectionRef}
      id="home-shop"
      aria-labelledby="home-shop-title"
      className="relative w-full overflow-hidden bg-[#F5F1E9] text-[#07111F]"
    >

      {/* SUBTLE PAPER TEXTURE */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.018]"
        style={{
          backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E\")",
        }}
      />

      <div className="relative mx-auto max-w-[1500px] px-5 py-16 sm:px-10 sm:py-24 lg:px-16 lg:py-28 xl:px-20">

        {/* SECTION HEADER */}
        <header
          data-shop-reveal
          className="flex items-center justify-between gap-4 border-b border-[#07111F]/10 pb-5"
        >

          <div className="flex items-center gap-2.5">
            <span className="size-2 shrink-0 rounded-full bg-[#03CEA4]" />

            <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#07111F]/65 sm:text-[10px] sm:tracking-[0.2em]">
              The Creative Explorer / Shop
            </span>
          </div>

          <span className="text-right text-[9px] font-medium uppercase tracking-[0.14em] text-[#07111F]/50 sm:text-[10px]">
            Curated for creativity
          </span>

        </header>

        {/* EDITORIAL INTRODUCTION */}
        <div className="grid items-end gap-7 pb-10 pt-12 sm:pb-14 sm:pt-16 lg:grid-cols-[1.5fr_0.65fr] lg:gap-16 lg:pt-20">

          <div>

            <div
              data-shop-reveal
              className="mb-6 flex items-center gap-3"
            >
              <span className="h-px w-7 bg-[#CA1551]" />

              <span className="text-[10px] font-bold uppercase tracking-[0.23em] text-[#CA1551]">
                Discover the collection
              </span>
            </div>

            <h2
              id="home-shop-title"
              className="font-abril text-[clamp(3.1rem,6.7vw,7.5rem)] leading-[1.02] tracking-[-0.055em]"
            >

              <span className="block overflow-hidden pb-[0.1em]">
                <span data-shop-word className="block">
                  Objects for
                </span>
              </span>

              <span className="block overflow-hidden pb-[0.1em]">
                <span data-shop-word className="block text-[#07111F]/45">
                  curious minds.
                </span>
              </span>

            </h2>

          </div>

          <div data-shop-reveal className="max-w-[400px] lg:pb-3">

            <p className="text-sm leading-[1.9] text-[#07111F]/65 sm:text-base">
              Thoughtfully selected art, tools and everyday inspiration for those who see creativity as a way of life.
            </p>

            <Link
              href="/shop"
              className="group mt-6 inline-flex items-center gap-4 border-b border-[#07111F]/20 pb-2 text-xs font-semibold transition-colors hover:text-[#345995]"
            >
              Explore the full collection

              <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>

          </div>

        </div>

        {/* CATEGORY NAVIGATION */}
        <div className="border-y border-[#07111F]/10 py-4">

          <div
            role="group"
            aria-label="Filter products by category"
            className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-wrap"
          >

            <CategoryButton
              label="All pieces"
              active={activeCategory === "ALL"}
              onClick={() => handleCategoryChange("ALL")}
            />

            {SHOP_CATEGORIES.map((category) => (
              <CategoryButton
                key={category.value}
                label={category.name}
                accent={category.accent}
                active={activeCategory === category.value}
                onClick={() => handleCategoryChange(category.value)}
              />
            ))}

          </div>

        </div>

        {/* COLLECTION INFORMATION */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 pt-7 sm:pb-8 sm:pt-9">

          <div className="flex items-center gap-3">

            <span
              className="size-2 rounded-full"
              style={{
                backgroundColor: selectedCategory?.accent ?? "#EAC435",
              }}
            />

            <h3 className="text-xs font-semibold sm:text-sm">
              {selectedCategory?.name ?? "The Collection"}
            </h3>

          </div>

          <p
            aria-live="polite"
            className="text-[10px] font-medium text-[#07111F]/50 sm:text-xs"
          >
            Showing {visibleProducts.length} of {filteredProducts.length} pieces
          </p>

        </div>

        {/* CATEGORY DESCRIPTION */}
        {selectedCategory && (
          <p className="mb-8 max-w-[560px] text-sm leading-7 text-[#07111F]/60">
            {selectedCategory.description}
          </p>
        )}

        {/* PRODUCT COLLECTION */}
        <div ref={gridRef}>

          {visibleProducts.length > 0 ? (

            <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4 lg:gap-x-6 xl:gap-x-8">

              {visibleProducts.map((product) => (
                <div
                  key={product.id}
                  data-shop-card
                  className="min-w-0"
                >
                  <ProductCard
                    product={product}
                    variant="compact"
                    theme="light"
                  />
                </div>
              ))}

            </div>

          ) : (

            /* EMPTY COLLECTION */
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-[#07111F]/15 bg-[#EEE8DB]/50 px-6 py-12 text-center">

              <div className="relative grid size-24 place-items-center">

                <div className="absolute inset-0 rounded-full border border-[#07111F]/10" />

                <div className="absolute right-0 top-1 size-3 rounded-full bg-[#EAC435]" />

                <div className="absolute bottom-2 left-1 size-2 rounded-full bg-[#03CEA4]" />

                <span className="grid size-16 place-items-center rounded-full bg-[#F7F3EA]">
                  <ShoppingBag className="size-7" strokeWidth={1.3} />
                </span>

              </div>

              <h3 className="mt-7 font-abril text-[28px] tracking-[-0.035em] sm:text-[34px]">
                The collection is taking shape.
              </h3>

              <p className="mt-4 max-w-[370px] text-sm leading-7 text-[#07111F]/55">
                New art supplies, creative objects and experiences will be introduced soon.
              </p>

              {activeCategory !== "ALL" && (
                <button
                  type="button"
                  onClick={() => handleCategoryChange("ALL")}
                  className="mt-7 inline-flex min-h-11 items-center gap-3 rounded-full bg-[#07111F] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#345995]"
                >
                  Explore all pieces
                  <ArrowRight className="size-4" />
                </button>
              )}

            </div>

          )}

        </div>

        {/* LOAD MORE PRODUCTS */}
        {hasMoreProducts && (
          <div className="mt-12 flex justify-center sm:mt-16">

            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + LOAD_MORE_COUNT)}
              className="group inline-flex min-h-12 items-center gap-6 rounded-full border border-[#07111F]/20 px-7 text-xs font-semibold transition-colors duration-300 hover:border-[#07111F] hover:bg-[#07111F] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#345995]"
            >
              Discover more pieces

              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </button>

          </div>
        )}

        {/* COLLECTION FOOTER */}
        <footer className="mt-12 flex flex-wrap items-center justify-between gap-5 border-t border-[#07111F]/10 pt-7 sm:mt-16">

          <div className="flex items-center gap-3">

            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#03CEA4]" />
              <span className="size-2 rounded-full bg-[#EAC435]" />
              <span className="size-2 rounded-full bg-[#FB4D3D]" />
            </div>

            <span className="text-[10px] font-medium uppercase tracking-[0.15em] text-[#07111F]/55">
              Explore. Create. Collect.
            </span>

          </div>

          <Link
            href="/shop"
            className="group inline-flex items-center gap-3 text-xs font-semibold transition-colors hover:text-[#345995]"
          >
            Discover the shop

            <span className="grid size-10 place-items-center rounded-full border border-[#07111F]/15 transition-colors duration-300 group-hover:border-[#07111F] group-hover:bg-[#07111F] group-hover:text-white">
              <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>

          </Link>

        </footer>

      </div>

    </section>
  );
}

/* CATEGORY FILTER BUTTON */

function CategoryButton({
  label,
  accent,
  active,
  onClick,
}: {
  label: string;
  accent?: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`group inline-flex min-h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border px-4 text-[11px] font-medium transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#345995] sm:px-5 sm:text-xs ${
        active
          ? "border-[#07111F] bg-[#07111F] text-white"
          : "border-[#07111F]/10 bg-transparent text-[#07111F]/65 hover:border-[#07111F]/30 hover:text-[#07111F]"
      }`}
    >

      {accent && (
        <span
          className="size-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: accent }}
        />
      )}

      {label}

    </button>
  );
}
