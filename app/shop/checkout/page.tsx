import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ShieldCheck,
} from "lucide-react";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import CheckoutClient, {
  type CheckoutAddress,
} from "@/app/components/ui/checkout/CheckoutClient";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Checkout | The Creative Explorer",
  description: "Review your TCE order and delivery information.",
};

export default async function CheckoutPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/sign-in?callbackUrl=%2Fshop%2Fcheckout");
  }

  const addresses = await prisma.address.findMany({
    where: {
      userId: session.user.id,
    },
    select: {
      id: true,
      label: true,
      firstName: true,
      lastName: true,
      phone: true,
      country: true,
      address1: true,
      address2: true,
      city: true,
      state: true,
      postalCode: true,
      isDefault: true,
    },
    orderBy: [
      { isDefault: "desc" },
      { createdAt: "desc" },
    ],
  });

  if (addresses.length === 0) {
    redirect("/account/addresses?callbackUrl=%2Fshop%2Fcheckout");
  }

  const checkoutAddresses: CheckoutAddress[] = addresses.map(
    (address) => ({
      id: address.id,
      label: address.label,
      firstName: address.firstName,
      lastName: address.lastName,
      phone: address.phone,
      country: address.country,
      address1: address.address1,
      address2: address.address2,
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      isDefault: address.isDefault,
    }),
  );

  return (
    <main className="relative min-h-screen bg-[#F7F3EA] text-[#07111F]">
      <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 lg:px-14 lg:py-14">

        {/* Top navigation */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/shop/cart"
            className="inline-flex items-center gap-2 text-sm text-[#07111F]/60 transition hover:text-[#07111F]"
          >
            <ArrowLeft className="size-4" />
            Back to cart
          </Link>

          <div className="flex items-center gap-2 text-xs text-[#07111F]/60">
            <ShieldCheck className="size-4 text-[#03CEA4]" />
            Checkout
          </div>
        </header>

        {/* Checkout heading */}
        <div className="mt-9 border-b border-[#07111F]/10 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#07111F]/50">
            The Creative Explorer
          </p>

          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            Complete your order
            <span className="text-[#CA1551]">.</span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-7 text-[#07111F]/60">
            Confirm your delivery address and review your
            items before continuing.
          </p>
        </div>

        {/* Checkout progress */}
        <div className="mt-7 flex items-center gap-3 sm:gap-5">
          <Link
            href="/shop/cart"
            className="flex items-center gap-2 text-xs font-medium sm:text-sm"
          >
            <span className="grid size-7 place-items-center rounded-full bg-[#03CEA4]/20">
              <Check className="size-3.5" />
            </span>
            Cart
          </Link>

          <div className="h-px w-6 bg-[#07111F]/15 sm:w-12" />

          <div
            aria-current="step"
            className="flex items-center gap-2 text-xs font-semibold sm:text-sm"
          >
            <span className="grid size-7 place-items-center rounded-full bg-[#07111F] text-xs text-white">
              2
            </span>
            Checkout
          </div>

          <div className="h-px w-6 bg-[#07111F]/15 sm:w-12" />

          <div className="flex items-center gap-2 text-xs text-[#07111F]/40 sm:text-sm">
            <span className="grid size-7 place-items-center rounded-full border border-[#07111F]/15">
              3
            </span>
            Payment
          </div>
        </div>

        {/* Checkout content */}
        <section className="mt-9">
          <CheckoutClient addresses={checkoutAddresses} />
        </section>

        {/* Footer */}
        <footer className="mt-16 border-t border-[#07111F]/10 pt-8 text-center">
          <p className="text-sm font-semibold">
            Explore Creativity. Build Innovation.
          </p>

          <p className="mt-2 text-xs text-[#07111F]/45">
            The Creative Explorer
          </p>
        </footer>
      </div>
    </main>
  );
}