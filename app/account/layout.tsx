
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { auth } from "@/auth";
import Navbar from "@/app/components/ui/layout/Navbar";
import AccountSidebar from "@/app/components/ui/account/AccountSidebar";

export const dynamic = "force-dynamic";

export default async function AccountLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/sign-in?callbackUrl=%2Faccount");
  }

  const name =
    session.user.name ||
    session.user.email?.split("@")[0] ||
    "Explorer";

  const email = session.user.email || "";

  return (
    <>
      <Navbar />

      <main className="min-h-[100svh] w-full bg-[#F7F3EA] pt-[78px] text-[#07111F]">

        <div className="mx-auto max-w-[1440px] px-5 pb-12 pt-7 sm:px-8 lg:px-14 lg:pt-10">

          {/* BREADCRUMB */}

          <div className="mb-7 flex items-center gap-2 text-[11px] font-medium text-[#07111F]/50">

            <Link
              href="/"
              className="transition-colors hover:text-[#CA1551]"
            >
              Home
            </Link>

            <ChevronRight className="size-3" />

            <span className="text-[#07111F]">
              My account
            </span>

          </div>

          {/* ACCOUNT CONTENT */}

          <div className="grid min-w-0 gap-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[270px_minmax(0,1fr)]">

            <AccountSidebar
              name={name}
              email={email}
            />

            <div className="min-w-0">
              {children}
            </div>

          </div>

        </div>

        {/* ACCOUNT FOOTER */}

        <footer className="border-t border-[#07111F]/10">

          <div className="mx-auto flex min-h-[68px] max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-14">

            <p className="text-[11px] text-[#07111F]/55">
              © {new Date().getFullYear()} The Creative Explorer.
            </p>

            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#07111F]/50">
              Explore Creativity. Build Innovation.
            </p>

            <Link
              href="/contact"
              className="text-xs font-medium text-[#345995] hover:text-[#CA1551]"
            >
              Need help?
            </Link>

          </div>

        </footer>

      </main>
    </>
  );
}
