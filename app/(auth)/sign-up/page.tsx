
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  LockKeyhole,
  Sparkles,
} from "lucide-react";

import SignUpForm from "@/app/components/ui/auth/SignUpForm";

export const metadata: Metadata = {
  title: "Create Account | The Creative Explorer",
  description:
    "Create your TCE account to manage orders, saved addresses and checkout.",
};

type SignUpPageProps = {
  searchParams?: Promise<{
    callbackUrl?: string | string[];
  }>;
};

function getSafeCallbackUrl(value?: string | string[]) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return "/account";
  }

  try {
    const base = "https://tce.local";
    const url = new URL(value, base);

    if (
      url.origin !== base ||
      url.pathname.startsWith("//")
    ) {
      return "/account";
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/account";
  }
}

export default async function SignUpPage({
  searchParams,
}: SignUpPageProps) {
  const params = (await searchParams) ?? {};
  const callbackUrl = getSafeCallbackUrl(params.callbackUrl);

  return (
    <main className="flex min-h-[100svh] w-full flex-col bg-[#F7F3EA] text-[#07111F]">

      {/* HEADER */}

      <header className="border-b border-[#07111F]/10">
        <div className="mx-auto flex min-h-[78px] max-w-[1500px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-14">

          <Link
            href="/"
            aria-label="The Creative Explorer home"
            className="flex items-center gap-4"
          >
            <div className="font-bebit text-[42px] leading-none tracking-[-0.06em]">
              <span className="text-[#EAC435]">T</span>
              <span className="text-[#03CEA4]">C</span>
              <span className="text-[#FB4D3D]">E</span>
            </div>

            <span className="hidden h-8 w-px bg-[#07111F]/15 sm:block" />

            <div className="hidden text-[9px] font-semibold uppercase leading-relaxed tracking-[0.15em] sm:block">
              The Creative
              <span className="block">Explorer</span>
            </div>
          </Link>

          <Link
            href="/"
            className="group inline-flex min-h-10 items-center gap-2 rounded-full border border-[#07111F]/15 px-4 text-xs font-medium transition-colors hover:bg-[#07111F] hover:text-white"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
            Back home
          </Link>

        </div>
      </header>

      {/* MAIN CONTENT */}

      <div className="mx-auto grid w-full max-w-[1500px] flex-1 gap-8 px-5 py-6 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 lg:px-14 lg:py-8">

        {/* CREATIVE PANEL */}

        <section className="relative hidden min-h-[640px] flex-col justify-between overflow-hidden rounded-[2rem] bg-[#EEE8DB] p-8 lg:flex xl:p-12">

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                "radial-gradient(#07111F25 0.7px, transparent 0.7px)",
              backgroundSize: "24px 24px",
            }}
          />

          <div className="relative flex items-center justify-between">

            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-[#CA1551]" />

              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#07111F]/60">
                Become an explorer
              </p>
            </div>

            <Sparkles
              className="size-5 text-[#CA1551]"
              strokeWidth={1.5}
            />

          </div>

          {/* ABSTRACT ARTWORK */}

          <div className="relative mx-auto flex w-full max-w-[380px] flex-1 items-center justify-center py-8">
            <CreativeArtwork />
          </div>

          {/* BRAND MESSAGE */}

          <div className="relative">

            <h2 className="font-abril text-[clamp(2.6rem,3.8vw,4.2rem)] leading-[0.98] tracking-[-0.045em]">
              Every creation begins with a
              <span className="block text-[#CA1551]">
                possibility.
              </span>
            </h2>

            <p className="mt-5 max-w-sm text-sm leading-7 text-[#07111F]/65">
              A space for curious minds, creative expressions
              and ideas worth building.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#07111F]/10 pt-5">

              <div className="flex gap-1.5">
                <span className="size-2 rounded-full bg-[#EAC435]" />
                <span className="size-2 rounded-full bg-[#03CEA4]" />
                <span className="size-2 rounded-full bg-[#FB4D3D]" />
              </div>

              <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-[#07111F]/60">
                Explore Creativity. Build Innovation.
              </p>

            </div>

          </div>
        </section>

        {/* REGISTRATION PANEL */}

        <section className="flex min-w-0 items-center justify-center py-6 lg:py-8">

          <div className="w-full max-w-[560px]">

            {/* MOBILE BRAND ACCENT */}

            <div className="mb-7 flex items-center gap-1.5 lg:hidden">
              <span className="h-1 w-8 rounded-full bg-[#EAC435]" />
              <span className="h-1 w-5 rounded-full bg-[#03CEA4]" />
              <span className="h-1 w-3 rounded-full bg-[#FB4D3D]" />
            </div>

            {/* FORM HEADING */}

            <div className="mb-8">

              <div className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-[#03CEA4]" />

                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#07111F]/60">
                  Your TCE account
                </p>
              </div>

              <h1 className="mt-4 font-abril text-[clamp(2.6rem,4vw,3.8rem)] leading-[1.05] tracking-[-0.045em]">
                Your journey starts here
                <span className="text-[#CA1551]">.</span>
              </h1>

              <p className="mt-4 max-w-md text-sm leading-7 text-[#07111F]/65">
                Create your account and discover a world
                of creativity, art and new possibilities.
              </p>

            </div>

            {/* REGISTRATION FORM */}

            <SignUpForm callbackUrl={callbackUrl} />

          </div>

        </section>

      </div>

      {/* FOOTER */}

      <footer className="border-t border-[#07111F]/10">

        <div className="mx-auto flex min-h-[68px] max-w-[1500px] flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-14">

          <p className="text-[11px] text-[#07111F]/60">
            © {new Date().getFullYear()} The Creative Explorer.
          </p>

          <div className="flex items-center gap-2 text-[11px] text-[#07111F]/60">
            <LockKeyhole className="size-3.5 text-[#087D65]" />
            Secure account access
          </div>

          <Link
            href="/shop"
            className="group inline-flex items-center gap-2 text-[11px] font-semibold text-[#07111F]/70 transition-colors hover:text-[#CA1551]"
          >
            Explore the shop

            <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>

        </div>

      </footer>

    </main>
  );
}

/* TCE ABSTRACT ARTWORK */

function CreativeArtwork() {
  return (
    <svg
      viewBox="0 0 440 340"
      className="h-auto w-full"
      fill="none"
      aria-hidden="true"
    >

      <circle
        cx="220"
        cy="170"
        r="145"
        stroke="#07111F"
        strokeOpacity=".12"
      />

      <circle
        cx="220"
        cy="170"
        r="115"
        stroke="#07111F"
        strokeOpacity=".15"
        strokeDasharray="4 7"
      />

      <ellipse
        cx="220"
        cy="170"
        rx="180"
        ry="80"
        transform="rotate(-30 220 170)"
        stroke="#07111F"
        strokeOpacity=".2"
      />

      {/* YELLOW FORM */}

      <rect
        x="65"
        y="70"
        width="155"
        height="155"
        rx="3"
        fill="#EAC435"
        transform="rotate(-15 142 147)"
      />

      {/* BLUE FORM */}

      <path
        d="M220 35 A135 135 0 0 1 220 305 Z"
        fill="#345995"
      />

      {/* GREEN FORM */}

      <circle
        cx="255"
        cy="190"
        r="77"
        fill="#03CEA4"
      />

      {/* RED FORM */}

      <path
        d="M70 270 L180 115 L205 285 Z"
        fill="#FB4D3D"
      />

      {/* PINK ACCENT */}

      <circle
        cx="350"
        cy="65"
        r="16"
        fill="#CA1551"
      />

      {/* GRAPHIC DETAILS */}

      <rect
        x="120"
        y="105"
        width="85"
        height="85"
        transform="rotate(12 162 147)"
        stroke="#07111F"
        strokeOpacity=".4"
      />

      <circle
        cx="255"
        cy="190"
        r="43"
        stroke="#F7F3EA"
        strokeOpacity=".7"
      />

      <path
        d="M35 65 H65 M50 50 V80"
        stroke="#07111F"
        strokeWidth="1.5"
      />

      <path
        d="M365 270 H395 M380 255 V285"
        stroke="#07111F"
        strokeWidth="1.5"
      />

      <circle
        cx="90"
        cy="310"
        r="4"
        fill="#07111F"
      />

      <circle
        cx="400"
        cy="145"
        r="4"
        fill="#07111F"
      />

    </svg>
  );
}
