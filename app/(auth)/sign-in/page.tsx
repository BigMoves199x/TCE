
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  LockKeyhole,
  PackageCheck,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import SignInForm from "@/app/components/ui/auth/SignInForm";

type SignInPageProps = {
  searchParams: Promise<{
    callbackUrl?: string;
    registered?: string;
  }>;
};

function getSafeCallbackUrl(value?: string) {
  const fallback = "/account";

  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return fallback;
  }

  try {
    const base = "https://tce.local";
    const url = new URL(value, base);

    if (url.origin !== base) {
      return fallback;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export default async function SignInPage({
  searchParams,
}: SignInPageProps) {
  const params = await searchParams;

  const callbackUrl = getSafeCallbackUrl(params.callbackUrl);
  const registered = params.registered === "true";

  return (
    <main className="relative flex min-h-[100svh] flex-col overflow-hidden bg-[#F7F3EA] text-[#07111F]">

      {/* HEADER */}

      <header className="relative z-10 border-b border-[#07111F]/10">
        <div className="mx-auto flex min-h-[78px] max-w-[1500px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-14">

          <Link
            href="/"
            aria-label="The Creative Explorer home"
            className="flex shrink-0 items-center gap-4"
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

          <Link
            href="/"
            className="group inline-flex min-h-10 items-center gap-2 rounded-full border border-[#07111F]/10 px-4 text-xs font-medium transition-colors hover:bg-[#07111F] hover:text-white"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
            Back home
          </Link>

        </div>
      </header>

      {/* MAIN CONTENT */}

      <div className="relative mx-auto grid w-full max-w-[1500px] flex-1 items-stretch gap-8 px-5 py-6 sm:px-8 sm:py-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:px-14">

        {/* CREATIVE BRAND PANEL */}

        <section className="relative hidden min-h-[640px] flex-col justify-between overflow-hidden rounded-[2rem] border border-[#07111F]/5 bg-[#EEE8DB] p-8 lg:flex xl:p-12">

          {/* BACKGROUND DETAILS */}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                "radial-gradient(#07111F18 0.7px, transparent 0.7px)",
              backgroundSize: "24px 24px",
            }}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-28 -top-28 size-[400px] rounded-full border border-[#07111F]/10"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 -left-32 size-[400px] rounded-full border border-[#07111F]/10"
          />

          {/* PANEL HEADER */}

          <div className="relative z-10 flex items-center justify-between gap-4">

            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-[#CA1551]" />

              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#07111F]/60">
                The art of exploration
              </span>
            </div>

            <Sparkles
              className="size-5 text-[#CA1551]"
              strokeWidth={1.5}
            />

          </div>

          {/* ABSTRACT ARTWORK */}

          <div className="relative mx-auto flex w-full max-w-[440px] flex-1 items-center justify-center py-6">
            <CreativeArtwork />
          </div>

          {/* BRAND MESSAGE */}

          <div className="relative z-10">

            <h1 className="max-w-xl font-abril text-[clamp(2.8rem,4.3vw,4.8rem)] leading-[0.98] tracking-[-0.045em]">
              Good things begin with
              <span className="block text-[#CA1551]">
                curiosity.
              </span>
            </h1>

            <p className="mt-5 max-w-md text-sm leading-7 text-[#07111F]/60">
              Explore something new. Create something meaningful.
              Make it yours.
            </p>

            <div className="mt-8 flex items-center justify-between gap-4 border-t border-[#07111F]/10 pt-5">

              <div className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#EAC435]" />
                <span className="size-2 rounded-full bg-[#03CEA4]" />
                <span className="size-2 rounded-full bg-[#FB4D3D]" />
              </div>

              <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-[#07111F]/50">
                Explore Creativity. Build Innovation.
              </p>

            </div>
          </div>
        </section>

        {/* SIGN IN PANEL */}

        <section className="flex min-w-0 items-center justify-center py-8 sm:py-12 lg:py-6">

          <div className="w-full max-w-[440px]">

            {/* MOBILE BRAND ACCENT */}

            <div className="mb-8 flex items-center gap-2 lg:hidden">
              <span className="h-1 w-8 rounded-full bg-[#EAC435]" />
              <span className="h-1 w-5 rounded-full bg-[#03CEA4]" />
              <span className="h-1 w-3 rounded-full bg-[#FB4D3D]" />
            </div>

            <div className="mb-8">

              <div className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-[#03CEA4]" />

                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#07111F]/50">
                  Your TCE account
                </p>
              </div>

              <h2 className="mt-5 font-abril text-[clamp(2.8rem,5vw,4rem)] leading-none tracking-[-0.045em]">
                Welcome back<span className="text-[#CA1551]">.</span>
              </h2>

              <p className="mt-4 max-w-sm text-sm leading-7 text-[#07111F]/60">
                Sign in to continue your creative journey and
                access your TCE account.
              </p>

            </div>

            {/* AUTHENTICATION FORM */}

            <div className="w-full">
              <SignInForm
                callbackUrl={callbackUrl}
                registered={registered}
              />
            </div>

            {/* ACCOUNT BENEFITS */}

            <div className="mt-10 grid grid-cols-3 gap-3 border-t border-[#07111F]/10 pt-6">

              <Feature
                icon={<PackageCheck className="size-5" strokeWidth={1.5} />}
                title="Your orders"
                color="#345995"
              />

              <Feature
                icon={<ShieldCheck className="size-5" strokeWidth={1.5} />}
                title="Secure access"
                color="#03CEA4"
              />

              <Feature
                icon={<Sparkles className="size-5" strokeWidth={1.5} />}
                title="TCE account"
                color="#CA1551"
              />

            </div>

          </div>

        </section>

      </div>

      {/* FOOTER */}

      <footer className="border-t border-[#07111F]/10">

        <div className="mx-auto flex min-h-[68px] max-w-[1500px] flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-14">

          <p className="text-[11px] text-[#07111F]/45">
            © {new Date().getFullYear()} The Creative Explorer.
          </p>

          <div className="flex items-center gap-2 text-[11px] text-[#07111F]/50">
            <LockKeyhole className="size-3.5 text-[#345995]" />
            Secure account access
          </div>

          <Link
            href="/shop"
            className="group inline-flex items-center gap-2 text-[11px] font-semibold text-[#07111F]/60 transition-colors hover:text-[#CA1551]"
          >
            Explore the shop
            <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>

        </div>

      </footer>

    </main>
  );
}

/* ACCOUNT FEATURE */

function Feature({
  icon,
  title,
  color,
}: {
  icon: React.ReactNode;
  title: string;
  color: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2.5 text-center">

      <span
        className="grid size-11 place-items-center rounded-xl border"
        style={{
          color,
          borderColor: `${color}25`,
          backgroundColor: `${color}12`,
        }}
      >
        {icon}
      </span>

      <p className="text-[10px] font-medium text-[#07111F]/65 sm:text-xs">
        {title}
      </p>

    </div>
  );
}

/* ORIGINAL TCE ABSTRACT ARTWORK */

function CreativeArtwork() {
  return (
    <svg
      viewBox="0 0 440 340"
      className="h-auto w-full"
      fill="none"
      aria-hidden="true"
    >

      {/* ORBIT LINES */}

      <circle
        cx="220"
        cy="170"
        r="145"
        stroke="#07111F"
        strokeOpacity="0.12"
      />

      <circle
        cx="220"
        cy="170"
        r="115"
        stroke="#07111F"
        strokeOpacity="0.12"
        strokeDasharray="4 7"
      />

      <ellipse
        cx="220"
        cy="170"
        rx="180"
        ry="82"
        transform="rotate(-35 220 170)"
        stroke="#07111F"
        strokeOpacity="0.18"
      />

      {/* YELLOW FORM */}

      <rect
        x="72"
        y="65"
        width="155"
        height="155"
        rx="3"
        transform="rotate(-13 149 142)"
        fill="#EAC435"
      />

      {/* BLUE FORM */}

      <path
        d="M225 40 A130 130 0 0 1 225 300 Z"
        fill="#345995"
      />

      {/* GREEN FORM */}

      <circle
        cx="249"
        cy="194"
        r="76"
        fill="#03CEA4"
      />

      {/* RED FORM */}

      <path
        d="M77 270 L183 121 L200 284 Z"
        fill="#FB4D3D"
      />

      {/* PINK ACCENT */}

      <circle
        cx="347"
        cy="64"
        r="15"
        fill="#CA1551"
      />

      {/* GRAPHIC DETAILS */}

      <rect
        x="126"
        y="108"
        width="82"
        height="82"
        transform="rotate(12 167 149)"
        stroke="#07111F"
        strokeOpacity="0.4"
      />

      <circle
        cx="249"
        cy="194"
        r="43"
        stroke="#F7F3EA"
        strokeOpacity="0.65"
      />

      <path
        d="M42 65 H68 M55 52 V78"
        stroke="#07111F"
        strokeWidth="1.5"
      />

      <path
        d="M364 260 H390 M377 247 V273"
        stroke="#07111F"
        strokeWidth="1.5"
      />

      <path
        d="M282 107 L304 85"
        stroke="#F7F3EA"
        strokeWidth="1.5"
      />

      <circle cx="94" cy="304" r="4" fill="#07111F" />

      <circle cx="395" cy="145" r="4" fill="#07111F" />

    </svg>
  );
}
