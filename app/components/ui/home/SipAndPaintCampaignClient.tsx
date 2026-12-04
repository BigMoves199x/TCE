
"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  ArrowUpRight,
  Palette,
  Paintbrush,
  Package,
  Ticket,
  GlassWater,
  Sparkles,
} from "lucide-react";

import ProductCard, {
  type ShopProduct,
} from "@/app/components/ui/shop/ProductCard";

gsap.registerPlugin(ScrollTrigger);

type SipAndPaintCampaignProps = {
  products: ShopProduct[];
};

export default function SipAndPaintCampaignClient({
  products,
}: SipAndPaintCampaignProps) {
  const sectionRef = useRef<HTMLElement>(null);

  const featuredProduct =
    products.find((product) => product.stock > 0 && product.imageUrl) ??
    products.find((product) => product.imageUrl) ??
    products[0];

  useLayoutEffect(() => {
    const section = sectionRef.current;

    if (!section) return;

    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const words = gsap.utils.toArray<HTMLElement>("[data-campaign-word]", section);
      const reveals = gsap.utils.toArray<HTMLElement>("[data-campaign-reveal]", section);
      const visual = section.querySelector("[data-campaign-visual]");
      const collection = section.querySelector("[data-campaign-collection]");
      const cards = gsap.utils.toArray<HTMLElement>("[data-campaign-card]", section);

      let entrance: gsap.core.Timeline | null = null;
      let collectionEntrance: gsap.core.Timeline | null = null;

      function revealCampaign(returning = false) {
        entrance?.kill();

        entrance = gsap.timeline({
          defaults: { ease: "power4.out" },
        });

        entrance.fromTo(
          words,
          {
            yPercent: returning ? -115 : 115,
            rotate: returning ? -2 : 2,
            autoAlpha: 0,
          },
          {
            yPercent: 0,
            rotate: 0,
            autoAlpha: 1,
            duration: 1.05,
            stagger: 0.1,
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
            stagger: 0.08,
          },
          0.2,
        );

        if (visual) {
          entrance.fromTo(
            visual,
            {
              scale: 0.94,
              y: returning ? -25 : 25,
              autoAlpha: 0,
            },
            {
              scale: 1,
              y: 0,
              autoAlpha: 1,
              duration: 1.15,
            },
            0.1,
          );
        }
      }

      function revealCollection(returning = false) {
        if (!cards.length) return;

        collectionEntrance?.kill();

        collectionEntrance = gsap.timeline();

        collectionEntrance.fromTo(
          cards,
          {
            y: returning ? -20 : 30,
            autoAlpha: 0,
          },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.8,
            stagger: 0.09,
            ease: "power3.out",
            clearProps: "transform,opacity,visibility",
          },
        );
      }

      const ambient = gsap.timeline({ paused: true });

      ambient.to(
        "[data-float-one]",
        {
          y: -12,
          rotation: 5,
          duration: 4.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        },
        0,
      );

      ambient.to(
        "[data-float-two]",
        {
          y: 14,
          rotation: -7,
          duration: 5.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        },
        0,
      );

      ambient.to(
        "[data-campaign-orbit]",
        {
          rotation: 360,
          duration: 32,
          repeat: -1,
          ease: "none",
        },
        0,
      );

      ambient.to(
        "[data-campaign-marquee]",
        {
          xPercent: -50,
          duration: 30,
          repeat: -1,
          ease: "none",
        },
        0,
      );

      const heroTrigger = ScrollTrigger.create({
        trigger: section.querySelector("[data-campaign-hero]"),
        start: "top 85%",
        end: "bottom 15%",
        onEnter: () => revealCampaign(false),
        onEnterBack: () => revealCampaign(true),
      });

      const collectionTrigger = collection
        ? ScrollTrigger.create({
            trigger: collection,
            start: "top 85%",
            end: "bottom 15%",
            onEnter: () => revealCollection(false),
            onEnterBack: () => revealCollection(true),
          })
        : null;

      const ambientTrigger = ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onEnter: () => ambient.play(),
        onEnterBack: () => ambient.play(),
        onLeave: () => ambient.pause(),
        onLeaveBack: () => ambient.pause(),
      });

      return () => {
        entrance?.kill();
        collectionEntrance?.kill();
        ambient.kill();
        heroTrigger.kill();
        collectionTrigger?.kill();
        ambientTrigger.kill();

        gsap.set(
          [...words, ...reveals, ...cards, ...(visual ? [visual] : [])],
          { clearProps: "transform,opacity,visibility" },
        );
      };
    }, section);

    return () => media.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="sip-and-paint"
      aria-labelledby="sip-and-paint-title"
      className="relative isolate w-full overflow-hidden bg-[#F2EEE3] text-[#07111F]"
    >

      {/* CAMPAIGN FRAME */}

      <div aria-hidden="true" className="pointer-events-none absolute inset-3 border border-[#07111F]/10 sm:inset-5" />

      {/* CAMPAIGN HERO */}

      <div
        data-campaign-hero
        className="relative mx-auto max-w-[1500px] px-6 pb-16 pt-8 sm:px-10 sm:pb-24 lg:px-14 xl:px-20"
      >

        {/* CAMPAIGN HEADER */}

        <header className="flex items-center justify-between gap-5 border-b border-[#07111F]/10 pb-5">

          <div data-campaign-reveal className="flex items-center gap-2.5">
            <span className="size-2 shrink-0 rounded-full bg-[#03CEA4]" />

            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#07111F]/60 sm:text-[10px]">
              The Creative Explorer Presents
            </p>
          </div>

          <p data-campaign-reveal className="text-right text-[9px] font-semibold uppercase tracking-[0.17em] text-[#CA1551] sm:text-[10px]">
            TCE / Creative Collection
          </p>

        </header>

        {/* HERO CONTENT */}

        <div className="relative grid items-center gap-12 pt-14 sm:pt-20 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:pt-24">

          {/* ABSTRACT SHAPES */}

          <div
            data-float-one
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 top-32 -z-10 size-40 rounded-full border border-[#03CEA4]/30"
          />

          <div
            data-float-two
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-10 -z-10 size-20 rotate-12 border border-[#FB4D3D]/25"
          />

          {/* CAMPAIGN TYPOGRAPHY */}

          <div className="relative">

            <div data-campaign-reveal className="mb-7 flex items-center gap-3">

              <span className="h-px w-7 bg-[#CA1551]" />

              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#CA1551]">
                The Painting Pack Collection
              </p>

            </div>

            <h2
              id="sip-and-paint-title"
              className="font-abril text-[clamp(4rem,11vw,10rem)] font-normal leading-[0.85] tracking-[-0.065em] lg:text-[clamp(5rem,8.5vw,10rem)]"
            >

              <span className="block overflow-hidden pb-[0.08em]">
                <span data-campaign-word className="block">
                  SIP.
                </span>
              </span>

              <span className="block overflow-hidden pb-[0.08em]">
                <span data-campaign-word className="block text-[#FB4D3D]">
                  PAINT.
                </span>
              </span>

              <span className="block overflow-hidden pb-[0.1em]">
                <span data-campaign-word className="block text-[0.86em] text-[#039C7D]">
                  CREATE.
                </span>
              </span>

            </h2>

            <div data-campaign-reveal className="mt-7 max-w-[430px]">

              <p className="text-base font-semibold tracking-[-0.02em] sm:text-lg">
                Your space. Your colours. Your creativity.
              </p>

              <p className="mt-4 text-sm leading-7 text-[#07111F]/65 sm:text-base sm:leading-8">
                Discover painting packs designed to make creativity an experience you can take anywhere. Choose a design, explore your imagination and make something uniquely yours.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">

                <Link
                  href="/shop/category/sip-and-paint"
                  className="group inline-flex min-h-12 items-center justify-center gap-4 rounded-full bg-[#07111F] px-6 text-xs font-semibold text-white transition-colors duration-300 hover:bg-[#345995]"
                >
                  Explore painting packs

                  <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>

                <Link
                  href="#painting-packs"
                  className="group inline-flex min-h-12 items-center gap-3 border-b border-[#07111F]/20 text-xs font-semibold transition-colors hover:text-[#345995]"
                >
                  Discover designs
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>

              </div>

            </div>

          </div>

          {/* PRODUCT CAMPAIGN VISUAL */}

          <div data-campaign-visual className="relative">

            <div className="relative aspect-[4/5] overflow-hidden rounded-[1.5rem] border border-[#07111F]/10 bg-[#E7DFCF] sm:aspect-[5/5] lg:aspect-[4/5]">

              {featuredProduct?.imageUrl ? (

                <Image
                  src={featuredProduct.imageUrl}
                  alt={featuredProduct.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />

              ) : (

                <div className="absolute inset-0 flex flex-col items-center justify-center">

                  <div className="relative grid size-40 place-items-center rounded-full border border-[#07111F]/10 sm:size-56">

                    <div className="absolute inset-5 rounded-full border border-[#07111F]/10" />

                    <div
                      data-campaign-orbit
                      className="absolute inset-0"
                    >
                      <span className="absolute left-1/2 top-0 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#03CEA4]" />
                    </div>

                    <Palette className="size-16 text-[#07111F]/45" strokeWidth={1} />

                  </div>

                  <p className="mt-8 font-bebit text-4xl tracking-tight text-[#07111F]/25">
                    TCE
                  </p>

                  <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#07111F]/45">
                    The Painting Pack Collection
                  </p>

                </div>

              )}

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />

              <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-[#F7F3EA]/95 px-4 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] sm:left-6 sm:top-6">

                <Sparkles className="size-3.5 text-[#CA1551]" />

                TCE Creative Collection

              </div>

              {featuredProduct && (
                <Link
                  href={`/shop/${featuredProduct.slug}`}
                  className="absolute bottom-5 right-5 grid size-12 place-items-center rounded-full bg-[#F7F3EA] text-[#07111F] transition-colors hover:bg-[#EAC435] sm:bottom-6 sm:right-6"
                  aria-label={`View ${featuredProduct.name}`}
                >
                  <ArrowUpRight className="size-5" />
                </Link>
              )}

            </div>

            {/* CANVAS INFORMATION TAG */}

            <div className="relative -mt-10 ml-4 w-fit max-w-[calc(100%-2rem)] rotate-[-3deg] bg-[#EAC435] px-6 py-5 shadow-[7px_8px_0_rgba(7,17,31,0.1)] sm:ml-7 sm:px-8 sm:py-6">

              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#07111F]/55">
                The Canvas
              </p>

              <p className="mt-2 font-abril text-4xl leading-none tracking-[-0.05em]">
                10 × 10
              </p>

              <p className="mt-2 text-xs font-medium">
                Pre-drawn canvas
              </p>

            </div>

          </div>

        </div>

        {/* CAMPAIGN FEATURES */}

        <div className="mt-14 grid gap-px overflow-hidden rounded-xl border border-[#07111F]/10 bg-[#07111F]/10 sm:mt-20 sm:grid-cols-3">

          <CampaignFeature
            icon={<Palette className="size-5" strokeWidth={1.5} />}
            title="Choose your design"
            description="Explore the TCE painting collection."
            accent="#EAC435"
          />

          <CampaignFeature
            icon={<Package className="size-5" strokeWidth={1.5} />}
            title="Order your pack"
            description="Select your favourite creative piece."
            accent="#FB4D3D"
          />

          <CampaignFeature
            icon={<Paintbrush className="size-5" strokeWidth={1.5} />}
            title="Create anywhere"
            description="Make time for your own creativity."
            accent="#03CEA4"
          />

        </div>

      </div>

      {/* PAINTING PACK COLLECTION */}

      <div
        data-campaign-collection
        id="painting-packs"
        className="relative scroll-mt-28 border-t border-[#07111F]/10 bg-[#F7F3EA]"
      >

        <div className="mx-auto max-w-[1500px] px-6 py-16 sm:px-10 sm:py-24 lg:px-14 xl:px-20">

          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#07111F]/10 pb-8">

            <div>

              <div className="flex items-center gap-3">

                <span className="size-2 rounded-full bg-[#FB4D3D]" />

                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#07111F]/55">
                  Find your creative piece
                </p>

              </div>

              <h3 className="mt-5 font-abril text-[clamp(2.8rem,5.5vw,5.5rem)] leading-[1.02] tracking-[-0.055em]">
                Take the creativity
                <span className="block text-[#345995]">
                  home.
                </span>
              </h3>

            </div>

            <Link
              href="/shop/category/sip-and-paint"
              className="group inline-flex items-center gap-3 border-b border-[#07111F]/20 pb-2 text-xs font-semibold transition-colors hover:text-[#345995]"
            >
              View all painting packs

              <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>

          </div>

          {products.length > 0 ? (

            <div className="mt-9 grid grid-cols-2 gap-x-3 gap-y-10 sm:mt-12 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4 xl:gap-x-8">

              {products.map((product) => (
                <div
                  key={product.id}
                  data-campaign-card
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

            <div className="mt-10 flex min-h-[280px] flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-[#07111F]/15 bg-[#EEE8DB]/50 px-6 py-12 text-center">

              <Palette className="size-10 text-[#07111F]/40" strokeWidth={1.2} />

              <h3 className="mt-6 font-abril text-3xl tracking-tight">
                Something creative is taking shape.
              </h3>

              <p className="mt-4 max-w-sm text-sm leading-7 text-[#07111F]/55">
                Discover the TCE collection as new painting designs become available.
              </p>

              <Link
                href="/shop"
                className="mt-6 inline-flex items-center gap-3 text-xs font-semibold"
              >
                Explore the shop
                <ArrowUpRight className="size-4" />
              </Link>

            </div>

          )}

        </div>

      </div>

      {/* LIVE SIP AND PAINT EXPERIENCE */}

      <div className="relative border-t border-[#07111F]/10">

        <div className="mx-auto max-w-[1500px] px-6 py-14 sm:px-10 sm:py-20 lg:px-14 xl:px-20">

          <div className="relative isolate grid items-center gap-8 overflow-hidden rounded-[1.5rem] bg-[#07111F] px-6 py-10 text-white sm:px-10 sm:py-12 lg:grid-cols-[1fr_auto] lg:gap-16 lg:px-12">

            <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 -z-10 size-80 rounded-full border border-white/10" />

            <div aria-hidden="true" className="pointer-events-none absolute right-12 top-12 -z-10 size-24 rotate-12 border border-[#EAC435]/20" />

            <div>

              <div className="flex items-center gap-3">

                <span className="size-2 rounded-full bg-[#03CEA4]" />

                <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#03CEA4]">
                  TCE / The Live Experience
                </p>

              </div>

              <h3 className="mt-5 font-abril text-[clamp(2.5rem,5vw,4.8rem)] leading-none tracking-[-0.045em]">
                Sip. Paint. <span className="text-[#EAC435]">Connect.</span>
              </h3>

              <p className="mt-5 max-w-[580px] text-sm leading-7 text-white/65">
                An evening to paint without pressure, sip something good, meet people and enjoy creativity for what it is — an experience.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5 text-xs text-white/60">

                <span className="inline-flex items-center gap-2">
                  <Palette className="size-4 text-[#EAC435]" />
                  Guided painting
                </span>

                <span className="inline-flex items-center gap-2">
                  <GlassWater className="size-4 text-[#03CEA4]" />
                  Drinks
                </span>

              </div>

            </div>

            <Link
              href="/events/sip-and-paint"
              className="group inline-flex min-h-12 w-fit items-center gap-4 rounded-full bg-[#EAC435] px-6 text-xs font-semibold text-[#07111F] transition-colors hover:bg-[#03CEA4]"
            >
              <Ticket className="size-4" />

              Explore the experience

              <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>

          </div>

        </div>

      </div>

      {/* CAMPAIGN MARQUEE */}

      <div aria-hidden="true" className="relative overflow-hidden bg-[#07111F] py-4">

        <div
          data-campaign-marquee
          className="flex w-max whitespace-nowrap"
        >

          {Array.from({ length: 12 }).map((_, index) => (
            <div key={index} className="flex items-center">

              <span className="px-6 text-[10px] font-semibold uppercase tracking-[0.22em] text-white">
                Sip
              </span>

              <span className="text-[#EAC435]">✦</span>

              <span className="px-6 text-[10px] font-semibold uppercase tracking-[0.22em] text-white">
                Paint
              </span>

              <span className="text-[#FB4D3D]">✦</span>

              <span className="px-6 text-[10px] font-semibold uppercase tracking-[0.22em] text-white">
                Create
              </span>

              <span className="text-[#03CEA4]">✦</span>

              <span className="px-6 text-[10px] font-semibold uppercase tracking-[0.22em] text-white">
                Connect
              </span>

              <span className="text-[#EAC435]">✦</span>

            </div>
          ))}

        </div>

      </div>

    </section>
  );
}

/* CAMPAIGN FEATURE */

function CampaignFeature({
  icon,
  title,
  description,
  accent,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  accent: string;
}) {
  return (
    <div className="flex items-center gap-4 bg-[#F7F3EA] px-5 py-6 sm:px-6">

      <span
        className="grid size-12 shrink-0 place-items-center rounded-xl border"
        style={{
          backgroundColor: `${accent}18`,
          borderColor: `${accent}35`,
        }}
      >
        {icon}
      </span>

      <div>

        <h3 className="text-xs font-semibold sm:text-sm">
          {title}
        </h3>

        <p className="mt-1 text-[11px] leading-5 text-[#07111F]/55">
          {description}
        </p>

      </div>

    </div>
  );
}
