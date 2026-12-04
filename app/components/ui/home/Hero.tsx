
"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { ArrowDown, ArrowUpRight, ShoppingBag } from "lucide-react";
import gsap from "gsap";
import Navbar from "../layout/Navbar";

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const select = gsap.utils.selector(hero);
      const ideas = select("[data-word-ideas]");
      const worth = select("[data-word-worth]");
      const building = select("[data-word-building]");
      const details = select("[data-hero-reveal]");
      const objects = select("[data-idea-object]");
      const paper = select("[data-paper-edge]");
      const halo = select("[data-center-halo]");
      const layers = select("[data-parallax]");

      let hasLeft = false;
      let entrance: gsap.core.Timeline | null = null;

      const ambient = gsap.timeline({ paused: true });

      select("[data-float]").forEach((element, index) => {
        ambient.to(element, {
          y: index % 2 === 0 ? -14 : 14,
          x: index % 2 === 0 ? 7 : -7,
          rotation: index % 2 === 0 ? 4 : -4,
          duration: 4.5 + index * 0.8,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }, 0);
      });

      ambient.to(select("[data-orbit-one]"), {
        rotation: 360,
        duration: 38,
        repeat: -1,
        ease: "none",
      }, 0);

      ambient.to(select("[data-orbit-two]"), {
        rotation: -360,
        duration: 48,
        repeat: -1,
        ease: "none",
      }, 0);

      ambient.to(select("[data-forming-square]"), {
        rotation: 360,
        duration: 55,
        repeat: -1,
        ease: "none",
      }, 0);

      select("[data-node]").forEach((element, index) => {
        ambient.to(element, {
          scale: 1.35,
          opacity: 0.45,
          duration: 1.8 + index * 0.3,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }, 0);
      });

      function revealHero(returning = false) {
        entrance?.kill();

        entrance = gsap.timeline({
          defaults: { ease: "power4.out" },
        });

        entrance.fromTo(ideas, {
          yPercent: returning ? -115 : 115,
          rotation: returning ? -2 : 2,
          autoAlpha: 0,
        }, {
          yPercent: 0,
          rotation: 0,
          autoAlpha: 1,
          duration: 0.95,
        }, 0);

        entrance.fromTo(worth, {
          x: returning ? 75 : -75,
          scale: 0.85,
          autoAlpha: 0,
        }, {
          x: 0,
          scale: 1,
          autoAlpha: 1,
          duration: 1.1,
          ease: "expo.out",
        }, 0.12);

        entrance.fromTo(building, {
          yPercent: returning ? -125 : 125,
          scaleY: 0.75,
          autoAlpha: 0,
        }, {
          yPercent: 0,
          scaleY: 1,
          autoAlpha: 1,
          duration: 1.1,
        }, 0.24);

        entrance.fromTo(details, {
          y: returning ? -18 : 18,
          autoAlpha: 0,
        }, {
          y: 0,
          autoAlpha: 1,
          duration: 0.7,
          stagger: 0.09,
          ease: "power3.out",
        }, 0.48);

        entrance.fromTo(objects, {
          scale: returning ? 1.08 : 0.75,
          autoAlpha: 0,
        }, {
          scale: 1,
          autoAlpha: 1,
          duration: 1.4,
          stagger: 0.08,
          ease: "power3.out",
        }, 0.08);

        entrance.fromTo(halo, {
          scale: 0.85,
          autoAlpha: 0,
        }, {
          scale: 1,
          autoAlpha: 1,
          duration: 1.5,
        }, 0);

        entrance.fromTo(paper, {
          y: 18,
          autoAlpha: 0,
        }, {
          y: 0,
          autoAlpha: 1,
          duration: 0.85,
        }, 0.35);
      }

      revealHero();
      ambient.play();

      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) {
          hasLeft = true;
          ambient.pause();
          entrance?.progress(1).pause();
          return;
        }

        ambient.resume();

        if (hasLeft && entry.intersectionRatio >= 0.45) {
          hasLeft = false;
          revealHero(true);
        }
      }, {
        threshold: [0, 0.15, 0.45, 0.75, 1],
      });

      observer.observe(hero);

      const parallax = layers.map((element, index) => ({
        strength: 6 + index * 5,
        x: gsap.quickTo(element, "x", { duration: 0.9, ease: "power3.out" }),
        y: gsap.quickTo(element, "y", { duration: 0.9, ease: "power3.out" }),
      }));

      function handlePointerMove(event: PointerEvent) {
  if (!hero || event.pointerType !== "mouse" || hasLeft) return;

  const rect = hero.getBoundingClientRect();

  if (!rect.width || !rect.height) return;

  const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
  const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;

  parallax.forEach((layer) => {
    layer.x(x * layer.strength);
    layer.y(y * layer.strength);
  });
}
      function resetParallax() {
        parallax.forEach((layer) => {
          layer.x(0);
          layer.y(0);
        });
      }

      hero.addEventListener("pointermove", handlePointerMove);
      hero.addEventListener("pointerleave", resetParallax);

      return () => {
        observer.disconnect();
        hero.removeEventListener("pointermove", handlePointerMove);
        hero.removeEventListener("pointerleave", resetParallax);
        entrance?.kill();
        ambient.kill();
        gsap.killTweensOf(layers);
        gsap.set([ideas, worth, building, details, objects, paper, halo], {
          clearProps: "all",
        });
      };
    });

    return () => media.revert();
  }, []);

  function scrollToNextSection() {
    const nextSection = heroRef.current?.nextElementSibling;
    if (!nextSection) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    nextSection.scrollIntoView({
      behavior: reducedMotion ? "instant" : "smooth",
      block: "start",
    });
  }

  return (
    <section
      ref={heroRef}
      id="home"
      className="relative isolate flex min-h-[100svh] w-full flex-col overflow-hidden bg-[#F7F3EA] px-5 pb-16 pt-28 text-[#07111F] sm:px-8 sm:pb-20 sm:pt-32 lg:px-16"
    >
      <Navbar />

      {/* BACKGROUND */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: "linear-gradient(#07111F 1px, transparent 1px), linear-gradient(90deg, #07111F 1px, transparent 1px)",
            backgroundSize: "76px 76px",
          }}
        />

        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' opacity='.8' filter='url(%23noise)'/%3E%3C/svg%3E\")",
          }}
        />

        <div className="absolute left-1/2 top-[45%] size-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80 blur-[110px] sm:size-[750px]" />

        <div className="absolute -left-40 top-[12%] size-[350px] rounded-full bg-[#EAC435]/[0.07] blur-[100px]" />
        <div className="absolute -right-40 bottom-[10%] size-[350px] rounded-full bg-[#03CEA4]/[0.06] blur-[100px]" />
      </div>

      {/* CENTRAL IDEA HALO */}
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[46%] size-[300px] -translate-x-1/2 -translate-y-1/2 sm:size-[480px] lg:size-[650px]">
        <div data-parallax className="absolute inset-0">
          <div data-center-halo className="absolute inset-0">
            <div className="absolute inset-0 rounded-full border border-[#07111F]/[0.045]" />
            <div className="absolute inset-[16%] rounded-full border border-dashed border-[#345995]/[0.09]" />
            <div className="absolute inset-[34%] rounded-full border border-[#07111F]/[0.035]" />
          </div>
        </div>
      </div>

      {/* LEFT — EXPLORATION */}
      <div aria-hidden="true" className="pointer-events-none absolute left-[3%] top-[25%] hidden w-[18vw] max-w-[255px] lg:block xl:left-[7%]">
        <div data-parallax>
          <div data-idea-object>
            <div data-float className="relative aspect-square">

              <div className="absolute inset-[8%] rounded-full border border-[#07111F]/15" />
              <div className="absolute inset-[23%] rounded-full border border-[#345995]/20" />
              <div className="absolute inset-[36%] rounded-full border border-[#07111F]/10" />

              <div data-orbit-one className="absolute inset-0 rounded-full border border-dashed border-[#07111F]/15">
                <span className="absolute left-1/2 top-0 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#03CEA4]" />
              </div>

              <div className="absolute left-1/2 top-1/2 size-[28%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#EAC435] shadow-[0_12px_35px_rgba(234,196,53,0.22)]" />

              <span data-node className="absolute left-[19%] top-[29%] size-2.5 rounded-full bg-[#FB4D3D]" />
              <span data-node className="absolute bottom-[18%] right-[22%] size-2 rounded-full bg-[#345995]" />

              <span className="absolute left-0 top-1/2 h-px w-full bg-[#07111F]/10" />
              <span className="absolute left-1/2 top-0 h-full w-px bg-[#07111F]/10" />

              <span className="absolute -left-2 bottom-0 text-2xl font-light text-[#CA1551]">+</span>
              <span className="absolute -right-3 top-4 text-xl font-light text-[#345995]">×</span>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT — CREATIVE FORMATION */}
      <div aria-hidden="true" className="pointer-events-none absolute right-[3%] top-[22%] hidden w-[19vw] max-w-[280px] lg:block xl:right-[6%]">
        <div data-parallax>
          <div data-idea-object>
            <div data-float className="relative aspect-square">

              <div data-orbit-two className="absolute inset-0 rounded-full border border-dashed border-[#07111F]/20">
                <span className="absolute bottom-[10%] right-[10%] size-3 rounded-full bg-[#FB4D3D]" />
              </div>

              <div className="absolute inset-[19%] rounded-full border border-[#07111F]/10" />

              <div className="absolute left-1/2 top-1/2 size-[57%] -translate-x-1/2 -translate-y-1/2">
                <div data-forming-square className="absolute inset-0 border border-[#345995]/40" />
              </div>

              <div className="absolute left-[26%] top-[25%] size-[32%] rotate-[-12deg] rounded-[2px] bg-[#345995]" />

              <div className="absolute bottom-[25%] right-[24%] size-[31%] rotate-[16deg] rounded-[2px] bg-[#FB4D3D]/90 mix-blend-multiply" />

              <div className="absolute bottom-[19%] left-[20%] size-[18%] rounded-full bg-[#03CEA4]" />

              <span data-node className="absolute right-[18%] top-[15%] size-3 rounded-full bg-[#EAC435]" />

              <span className="absolute -right-2 bottom-3 text-2xl font-light text-[#CA1551]">+</span>
            </div>
          </div>
        </div>
      </div>

      {/* LOWER LEFT — SKETCH */}
      <div aria-hidden="true" className="pointer-events-none absolute bottom-[20%] left-[9%] hidden lg:block">
        <div data-parallax>
          <div data-idea-object>
            <div data-float className="relative h-24 w-36">
              <span className="absolute left-0 top-4 h-px w-24 -rotate-12 bg-[#EAC435]" />
              <span className="absolute left-8 top-10 h-px w-28 rotate-6 bg-[#07111F]/25" />
              <span className="absolute left-3 top-16 h-px w-20 -rotate-12 bg-[#345995]/45" />
              <span data-node className="absolute right-1 top-0 size-2 rounded-full bg-[#FB4D3D]" />
              <span className="absolute bottom-0 left-8 size-2 rounded-full bg-[#03CEA4]" />
            </div>
          </div>
        </div>
      </div>

      {/* LOWER RIGHT — CONNECTION */}
      <div aria-hidden="true" className="pointer-events-none absolute bottom-[20%] right-[11%] hidden lg:block">
        <div data-parallax>
          <div data-idea-object>
            <div data-float className="relative size-24">
              <span className="absolute inset-0 rounded-full border border-[#07111F]/20" />
              <span className="absolute inset-4 rounded-full border border-[#07111F]/10" />
              <span className="absolute left-1/2 top-1/2 h-[135%] w-px -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#07111F]/15" />
              <span className="absolute left-1/2 top-1/2 h-px w-[135%] -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#07111F]/15" />
              <span data-node className="absolute right-0 top-1/2 size-3 rounded-full bg-[#CA1551]" />
            </div>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1100px] flex-1 flex-col items-center justify-center py-8 text-center sm:py-12">

        {/* BRAND SIGNATURE */}
        <div data-hero-reveal className="mb-7 flex items-center gap-3 sm:mb-9">
          <span className="h-px w-6 bg-[#07111F]/20 sm:w-10" />
          <span className="text-[9px] font-semibold uppercase tracking-[0.23em] text-[#07111F]/65 sm:text-[10px] sm:tracking-[0.32em]">
            The Creative Explorer
          </span>
          <span className="h-px w-6 bg-[#07111F]/20 sm:w-10" />
        </div>

        {/* HEADLINE */}
        <h1 className="mx-auto w-full max-w-[900px] text-center font-black text-[clamp(3.5rem,13vw,5.5rem)] leading-[0.86] tracking-[-0.065em] sm:text-[clamp(5rem,10vw,7rem)] lg:text-[clamp(6rem,8.4vw,9rem)]">

          <span className="block overflow-hidden pb-[0.12em]">
            <span data-word-ideas className="block text-[#07111F]">
              Ideas
            </span>
          </span>

          <span className="block overflow-hidden pb-[0.12em]">
            <span data-word-worth className="block text-[#CA1551]">
              Worth
            </span>
          </span>

          <span className="block overflow-hidden pb-[0.14em]">
            <span data-word-building className="block origin-bottom text-[#345995]">
              Building.
            </span>
          </span>

        </h1>

        {/* BRAND CAPTION */}
        <div data-hero-reveal className="mx-auto mt-5 flex max-w-[600px] flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:mt-7 sm:gap-x-4">
          <span className="text-[9px] font-semibold uppercase tracking-[0.15em] text-[#07111F]/65 sm:text-[11px] sm:tracking-[0.22em]">
            Branding
          </span>

          <span className="size-1.5 rounded-full bg-[#FB4D3D]" />

          <span className="text-[9px] font-semibold uppercase tracking-[0.15em] text-[#07111F]/65 sm:text-[11px] sm:tracking-[0.22em]">
            Technology
          </span>

          <span className="size-1.5 rounded-full bg-[#EAC435]" />

          <span className="text-[9px] font-semibold uppercase tracking-[0.15em] text-[#07111F]/65 sm:text-[11px] sm:tracking-[0.22em]">
            Creative Production
          </span>
        </div>

        {/* PRIMARY ACTIONS */}
        <div data-hero-reveal className="mt-8 flex w-full max-w-[420px] flex-col items-stretch justify-center gap-3 min-[420px]:w-auto min-[420px]:max-w-none min-[420px]:flex-row sm:mt-10">

          <Link
            href="/contact"
            className="group inline-flex min-h-[54px] items-center justify-center gap-5 rounded-full bg-[#07111F] px-7 text-[13px] font-semibold text-white transition-colors duration-300 hover:bg-[#345995] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#345995]"
          >
            Start a project
            <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>

          <Link
            href="/shop"
            className="group inline-flex min-h-[54px] items-center justify-center gap-3 rounded-full border border-[#07111F]/20 bg-white/30 px-7 text-[13px] font-semibold text-[#07111F] transition-colors duration-300 hover:border-[#EAC435] hover:bg-[#EAC435] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#345995]"
          >
            <ShoppingBag className="size-4" strokeWidth={1.7} />
            Explore the shop
            <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>

        </div>
      </div>

      {/* BOTTOM EDITORIAL DETAILS */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1450px] items-end justify-center pb-3 sm:pb-4 lg:justify-between">

        <p data-hero-reveal className="hidden text-[9px] font-semibold uppercase tracking-[0.22em] text-[#07111F]/50 lg:block">
          Explore / Create / Build
        </p>

        <div data-hero-reveal className="lg:absolute lg:bottom-3 lg:left-1/2 lg:-translate-x-1/2">
          <button
            type="button"
            onClick={scrollToNextSection}
            aria-label="Scroll to the next section"
            className="group flex flex-col items-center gap-3 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#345995]"
          >
            <span className="text-[9px] font-semibold uppercase tracking-[0.28em] text-[#07111F]/60">
              Scroll
            </span>

            <span className="grid size-9 place-items-center rounded-full border border-[#07111F]/15 transition-colors duration-300 group-hover:border-[#03CEA4] group-hover:bg-[#03CEA4]">
              <ArrowDown className="size-4 transition-transform duration-300 group-hover:translate-y-0.5" strokeWidth={1.6} />
            </span>
          </button>
        </div>

        <p data-hero-reveal className="hidden text-[9px] font-semibold uppercase tracking-[0.22em] text-[#07111F]/50 lg:block">
          TCE / 2026
        </p>

      </div>

      {/* TORN PAPER TRANSITION */}
      <div
        data-paper-edge
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[45px] sm:h-[55px]"
      >
        <svg
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <path
            d="M0 25 L35 30 L70 23 L105 34 L140 27 L180 35 L220 20 L260 31 L300 24 L340 36 L380 26 L420 34 L460 21 L500 31 L540 24 L580 37 L620 28 L660 35 L700 22 L740 32 L780 23 L820 36 L860 26 L900 34 L940 20 L980 30 L1020 24 L1060 35 L1100 27 L1140 36 L1180 22 L1220 32 L1260 25 L1300 35 L1340 23 L1380 32 L1440 25 V60 H0 Z"
            fill="#07111F"
            opacity="0.07"
          />

          <path
            d="M0 29 L35 34 L70 27 L105 38 L140 31 L180 39 L220 24 L260 35 L300 28 L340 40 L380 30 L420 38 L460 25 L500 35 L540 28 L580 41 L620 32 L660 39 L700 26 L740 36 L780 27 L820 40 L860 30 L900 38 L940 24 L980 34 L1020 28 L1060 39 L1100 31 L1140 40 L1180 26 L1220 36 L1260 29 L1300 39 L1340 27 L1380 36 L1440 29 V60 H0 Z"
            fill="#F3EFE5"
          />
        </svg>

        <span className="absolute bottom-2 left-[8%] h-px w-5 -rotate-6 bg-[#07111F]/10" />
        <span className="absolute bottom-3 left-[28%] h-px w-7 rotate-6 bg-[#07111F]/10" />
        <span className="absolute bottom-2 left-[48%] h-px w-4 -rotate-6 bg-[#07111F]/10" />
        <span className="absolute bottom-3 left-[68%] h-px w-6 rotate-6 bg-[#07111F]/10" />
        <span className="absolute bottom-2 left-[88%] h-px w-5 -rotate-6 bg-[#07111F]/10" />
      </div>

    </section>
  );
}
