
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import AccountButton from "@/app/components/ui/account/AccountButton";
import {
  ArrowUpRight,
  Brush,
  Code2,
  Layers3,
  Menu,
  Sparkles,
  ChevronDown,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import CartButton from "@/app/components/ui/shop/CartButton";

const NAV_LINKS = [
  { name: "Home", href: "/" },
  { name: "Shop", href: "/shop" },
  { name: "Work", href: "/portfolio" },
  { name: "About", href: "/about" },
];

export default function Navbar() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const aboutRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [aboutOpen, setAboutOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  function isActive(href: string) {
    return href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);
  }

  function clearCloseTimer() {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function openAbout() {
    clearCloseTimer();
    setAboutOpen(true);
  }

  function closeAbout() {
    clearCloseTimer();
    setAboutOpen(false);
  }

  function scheduleAboutClose() {
    clearCloseTimer();
    closeTimer.current = setTimeout(() => {
      setAboutOpen(false);
    }, 180);
  }

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 20);
    }

    function handleOutsideClick(event: PointerEvent) {
      const target = event.target as Node;

      if (!navRef.current?.contains(target)) {
        setMobileOpen(false);
        setAboutOpen(false);
      } else if (!aboutRef.current?.contains(target)) {
        setAboutOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAboutOpen(false);
        setMobileOpen(false);
      }
    }

    function handleResize() {
      if (window.innerWidth >= 1024) {
        setMobileOpen(false);
      } else {
        setAboutOpen(false);
      }
    }

    handleScroll();

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);

      if (closeTimer.current) {
        clearTimeout(closeTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    setAboutOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header
      ref={navRef}
      className={`fixed inset-x-0 top-0 z-50 border-b border-[#07111F]/10 bg-[#F7F3EA]/95 text-[#07111F] backdrop-blur-xl transition-shadow duration-300 ${
        scrolled ? "shadow-[0_8px_30px_rgba(7,17,31,0.045)]" : ""
      }`}
    >
      <div className="relative mx-auto flex min-h-[78px] max-w-[1500px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-14 xl:px-20">

        {/* BRAND */}

        <Link
          href="/"
          aria-label="The Creative Explorer home"
          className="group flex shrink-0 items-center gap-4"
        >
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

        {/* DESKTOP NAVIGATION */}

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-5 lg:flex xl:gap-8"
        >
          {NAV_LINKS.filter((link) => link.href !== "/about").map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={`group relative inline-flex min-h-10 items-center gap-2 whitespace-nowrap text-xs font-medium transition-colors duration-300 ${
                isActive(link.href)
                  ? "text-[#07111F]"
                  : "text-[#07111F]/55 hover:text-[#07111F]"
              }`}
            >
              {link.href === "/shop" && (
                <span className="size-1.5 rounded-full bg-[#03CEA4]" />
              )}

              {link.name}

              <span
                className={`absolute inset-x-0 bottom-0.5 h-px origin-left bg-[#CA1551] transition-transform duration-300 ${
                  isActive(link.href)
                    ? "scale-x-100"
                    : "scale-x-0 group-hover:scale-x-100"
                }`}
              />
            </Link>
          ))}

          {/* ABOUT NAVIGATION */}

          <div
            ref={aboutRef}
            className="relative flex items-center"
            onMouseEnter={openAbout}
            onMouseLeave={scheduleAboutClose}
            onFocusCapture={clearCloseTimer}
            onBlurCapture={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                scheduleAboutClose();
              }
            }}
          >
            <Link
              href="/about"
              aria-current={isActive("/about") ? "page" : undefined}
              className={`group relative inline-flex min-h-10 items-center text-xs font-medium transition-colors ${
                isActive("/about") || aboutOpen
                  ? "text-[#07111F]"
                  : "text-[#07111F]/55 hover:text-[#07111F]"
              }`}
            >
              About

              <span
                className={`absolute inset-x-0 bottom-0.5 h-px origin-left bg-[#CA1551] transition-transform duration-300 ${
                  isActive("/about") || aboutOpen
                    ? "scale-x-100"
                    : "scale-x-0 group-hover:scale-x-100"
                }`}
              />
            </Link>

            <button
              type="button"
              aria-label="Toggle About preview"
              aria-expanded={aboutOpen}
              aria-controls="about-preview"
              onClick={() => {
                if (aboutOpen) closeAbout();
                else openAbout();
              }}
              className="grid size-8 place-items-center rounded-full text-[#07111F]/50 transition-colors hover:bg-[#07111F]/5 hover:text-[#07111F]"
            >
              <ChevronDown
                className={`size-3 transition-transform duration-300 ${
                  aboutOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* ABOUT PREVIEW */}

            {aboutOpen && (
              <div
                id="about-preview"
                className="absolute right-[-100px] top-full w-[620px] pt-5 xl:right-[-150px]"
              >
                <div className="grid grid-cols-[0.95fr_1.05fr] overflow-hidden rounded-[1.5rem] border border-[#07111F]/10 bg-[#F7F3EA] p-3 shadow-[0_25px_70px_rgba(7,17,31,0.13)]">

                  {/* PREVIEW ARTWORK */}

                  <div className="relative flex min-h-[280px] flex-col justify-between overflow-hidden rounded-[1.15rem] bg-[#EEE8DB] p-6">

                    <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 size-52 rounded-full border border-[#07111F]/10" />

                    <div aria-hidden="true" className="pointer-events-none absolute -bottom-14 -left-14 size-52 rounded-full border border-[#07111F]/10" />

                    <div aria-hidden="true" className="pointer-events-none absolute right-8 top-20 size-14 rotate-12 border border-[#CA1551]/20" />

                    <div className="relative flex items-center justify-between">
                      <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#07111F]/55">
                        About TCE
                      </span>

                      <Sparkles className="size-4 text-[#CA1551]" />
                    </div>

                    <div className="relative">
                      <p className="font-abril text-[2.9rem] leading-[0.95] tracking-[-0.045em]">
                        Ideas
                        <span className="block text-[#CA1551]">worth</span>
                        <span className="block text-[#345995]">building.</span>
                      </p>

                      <div className="mt-6 flex items-center gap-2">
                        <PreviewIcon color="#EAC435">
                          <Brush className="size-4" />
                        </PreviewIcon>

                        <PreviewIcon color="#03CEA4">
                          <Code2 className="size-4" />
                        </PreviewIcon>

                        <PreviewIcon color="#FB4D3D">
                          <Layers3 className="size-4" />
                        </PreviewIcon>
                      </div>
                    </div>

                  </div>

                  {/* PREVIEW CONTENT */}

                  <div className="flex flex-col px-6 py-5">

                    <div className="flex items-center gap-2">
                      <span className="size-1.5 rounded-full bg-[#03CEA4]" />

                      <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#07111F]/55">
                        Our Story
                      </p>
                    </div>

                    <h2 className="mt-5 font-abril text-[2rem] leading-[1.05] tracking-[-0.04em]">
                      Creativity, technology and execution under one direction.
                    </h2>

                    <p className="mt-4 text-xs leading-6 text-[#07111F]/60">
                      TCE is where ideas move beyond imagination into brands, products, systems and experiences.
                    </p>

                    <div className="mt-auto pt-6">
                      <Link
                        href="/about"
                        onClick={closeAbout}
                        className="group inline-flex items-center gap-3 border-b border-[#07111F]/20 pb-2 text-xs font-semibold transition-colors hover:text-[#345995]"
                      >
                        Explore our story

                        <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </Link>
                    </div>

                  </div>

                </div>
              </div>
            )}

          </div>
        </nav>

        {/* RIGHT ACTIONS */}

        <div className="flex shrink-0 items-center justify-end gap-2.5 sm:gap-4">
          <AccountButton />

          <CartButton theme="light" />

          <Link
            href="/contact"
            className="group hidden min-h-11 items-center justify-center gap-3 whitespace-nowrap rounded-full bg-[#07111F] px-5 text-xs font-semibold text-white transition-colors duration-300 hover:bg-[#345995] sm:inline-flex"
          >
            Start a project

            <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>

          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() => {
              closeAbout();
              setMobileOpen((current) => !current);
            }}
            className="grid size-11 place-items-center rounded-full border border-[#07111F]/15 text-[#07111F] transition-colors hover:bg-[#07111F] hover:text-white lg:hidden"
          >
            {mobileOpen ? (
              <X className="size-5" strokeWidth={1.5} />
            ) : (
              <Menu className="size-5" strokeWidth={1.5} />
            )}
          </button>

        </div>

      </div>

      {/* MOBILE NAVIGATION */}

      {mobileOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-78px)] overflow-y-auto border-b border-[#07111F]/10 bg-[#F7F3EA] shadow-[0_20px_40px_rgba(7,17,31,0.08)] lg:hidden"
        >
          <div className="mx-auto max-w-[1500px] px-5 pb-7 pt-4 sm:px-8">

            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className="group flex min-h-[70px] items-center justify-between border-b border-[#07111F]/10 transition-colors hover:text-[#345995]"
              >
                <div className="flex items-center gap-3">

                  <span className="font-abril text-[27px] tracking-[-0.035em]">
                    {link.name}
                  </span>

                  {isActive(link.href) && (
                    <span className="size-2 rounded-full bg-[#CA1551]" />
                  )}

                  {link.href === "/shop" && !isActive(link.href) && (
                    <span className="size-2 rounded-full bg-[#03CEA4]" />
                  )}

                </div>

                <ArrowUpRight className="size-5 text-[#07111F]/35 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            ))}

            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="mt-6 flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-[#07111F] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#345995]"
            >
              Start a project
              <ArrowUpRight className="size-4" />
            </Link>

            <div className="mt-7 flex items-center justify-between gap-3">

              <div className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#EAC435]" />
                <span className="size-2 rounded-full bg-[#03CEA4]" />
                <span className="size-2 rounded-full bg-[#FB4D3D]" />
              </div>

              <span className="text-[9px] font-semibold uppercase tracking-[0.15em] text-[#07111F]/50">
                Explore Creativity. Build Innovation.
              </span>

            </div>

          </div>
        </nav>
      )}

    </header>
  );
}

/* PREVIEW ICON */

function PreviewIcon({
  children,
  color,
}: {
  children: React.ReactNode;
  color: string;
}) {
  return (
    <span
      className="grid size-10 place-items-center rounded-xl border text-[#07111F]"
      style={{
        borderColor: `${color}45`,
        backgroundColor: `${color}20`,
      }}
    >
      {children}
    </span>
  );
}
