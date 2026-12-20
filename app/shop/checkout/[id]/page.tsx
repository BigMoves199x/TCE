import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Package,
  Clock3,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format-price";

type CheckoutSessionPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Checkout | The Creative Explorer",
};

export default async function CheckoutSessionPage({
  params,
}: CheckoutSessionPageProps) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect(
      `/sign-in?callbackUrl=${encodeURIComponent(
        `/shop/checkout/${id}`,
      )}`,
    );
  }

  const checkout = await prisma.checkoutSession.findFirst({
    where: {
      id,
      userId: session.user.id,
    },
    include: {
      address: true,
      items: true,
    },
  });

  if (!checkout) {
    notFound();
  }

  const expired =
    checkout.status === "EXPIRED" ||
    checkout.expiresAt.getTime() <= Date.now();

  if (
    checkout.status !== "ACTIVE" ||
    expired
  ) {
    const completed = checkout.status === "COMPLETED";
    const cancelled = checkout.status === "CANCELLED";

    return (
      <main className="flex min-h-[80vh] items-center justify-center bg-[#F7F3EA] px-5 text-[#07111F]">
        <div className="w-full max-w-lg rounded-3xl border border-[#07111F]/10 bg-white/70 p-8 text-center sm:p-12">

          <div className="mx-auto grid size-20 place-items-center rounded-full bg-[#EAC435]/20">
            {completed ? (
              <CheckCircle2 className="size-8" />
            ) : (
              <Clock3 className="size-8" />
            )}
          </div>

          <h1 className="mt-6 text-3xl font-semibold tracking-tight">
            {completed
              ? "Checkout completed."
              : cancelled
                ? "Checkout cancelled."
                : "Checkout expired."}
          </h1>

          <p className="mt-4 text-sm leading-7 text-[#07111F]/60">
            {completed
              ? "Visit your account to review your orders."
              : "This checkout session is no longer active. Return to your cart to start again."}
          </p>

          <Link
            href={
              completed
                ? "/account/orders"
                : "/shop/cart"
            }
            className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#07111F] px-7 text-sm font-semibold text-white transition hover:bg-[#345995]"
          >
            {completed ? "View orders" : "Return to cart"}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </main>
    );
  }

  const deliverySelected =
    checkout.shippingMethod !== null;

  const itemCount = checkout.items.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  const expirationTime =
    checkout.expiresAt.toLocaleTimeString("en-NG", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Lagos",
    });

  return (
    <main className="min-h-screen bg-[#F7F3EA] text-[#07111F]">
      <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 lg:px-14 lg:py-14">

        {/* Navigation */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/shop/checkout"
            className="inline-flex items-center gap-2 text-sm text-[#07111F]/60 transition hover:text-[#07111F]"
          >
            <ArrowLeft className="size-4" />
            Back to checkout
          </Link>

          <div className="flex items-center gap-2 text-xs text-[#07111F]/60">
            <ShieldCheck className="size-4 text-[#03CEA4]" />
            Order review
          </div>
        </header>

        {/* Heading */}
        <div className="mt-9 border-b border-[#07111F]/10 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#07111F]/50">
            The Creative Explorer
          </p>

          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            Almost yours
            <span className="text-[#CA1551]">.</span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-7 text-[#07111F]/60">
            Review your creative collection, confirm your
            delivery information and prepare for payment.
          </p>
        </div>

        {/* Validation notice */}
        <div className="mt-7 flex items-start gap-3 rounded-2xl border border-[#03CEA4]/25 bg-[#03CEA4]/[0.06] p-4">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#008C70]" />

          <div>
            <p className="text-sm font-semibold">
              Checkout prepared successfully
            </p>

            <p className="mt-1 text-xs leading-6 text-[#07111F]/60">
              Your products, prices and delivery address were
              validated when this checkout was created.
              Availability will be checked again before payment.
            </p>
          </div>
        </div>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_390px] lg:gap-10">

          {/* Left column */}
          <div className="space-y-6">

            {/* Delivery address */}
            <section className="rounded-3xl border border-[#07111F]/10 bg-white/60 p-5 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="grid size-11 place-items-center rounded-full bg-[#03CEA4]/15">
                    <MapPin className="size-5" />
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#07111F]/45">
                      Delivery address
                    </p>

                    <h2 className="mt-1 text-xl font-semibold">
                      {checkout.address.label}
                    </h2>
                  </div>
                </div>

                <Link
                  href="/shop/checkout"
                  className="rounded-full border border-[#07111F]/10 px-4 py-2 text-xs font-medium transition hover:bg-[#07111F]/5"
                >
                  Change
                </Link>
              </div>

              <div className="mt-6 rounded-2xl bg-[#F7F3EA] p-5 text-sm leading-7 text-[#07111F]/65">
                <p className="font-semibold text-[#07111F]">
                  {checkout.address.firstName}{" "}
                  {checkout.address.lastName}
                </p>

                <p className="mt-2">
                  {checkout.address.address1}
                </p>

                {checkout.address.address2 && (
                  <p>{checkout.address.address2}</p>
                )}

                <p>
                  {checkout.address.city},{" "}
                  {checkout.address.state}
                  {checkout.address.postalCode
                    ? ` ${checkout.address.postalCode}`
                    : ""}
                </p>

                <p>{checkout.address.country}</p>

                {checkout.address.phone && (
                  <p className="mt-2">
                    {checkout.address.phone}
                  </p>
                )}
              </div>
            </section>

            {/* Delivery method */}
            <section
              id="delivery-method"
              className="scroll-mt-28 rounded-3xl border border-[#07111F]/10 bg-white/60 p-5 sm:p-7"
            >
              <div className="flex items-center gap-3">
                <div className="grid size-11 place-items-center rounded-full bg-[#EAC435]/20">
                  <Truck className="size-5" />
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#07111F]/45">
                    Shipping
                  </p>

                  <h2 className="mt-1 text-xl font-semibold">
                    Delivery method
                  </h2>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-dashed border-[#07111F]/15 p-5">
                {deliverySelected ? (
                  <>
                    <p className="text-sm font-semibold">
                      {checkout.shippingMethod
                        ?.toLowerCase()
                        .replace(/_/g, " ")}
                    </p>

                    <p className="mt-2 text-sm text-[#07111F]/60">
                      Delivery fee:{" "}
                      {formatPrice(checkout.shipping)}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-semibold">
                      Delivery not selected
                    </p>

                    <p className="mt-2 text-sm leading-6 text-[#07111F]/60">
                      Delivery options and charges must be
                      confirmed before payment.
                    </p>
                  </>
                )}
              </div>
            </section>

            {/* Products */}
            <section className="rounded-3xl border border-[#07111F]/10 bg-white/60 p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <div className="grid size-11 place-items-center rounded-full bg-[#345995]/10">
                  <Package className="size-5" />
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#07111F]/45">
                    Your selection
                  </p>

                  <h2 className="mt-1 text-xl font-semibold">
                    Order items
                  </h2>
                </div>
              </div>

              <div className="mt-6 divide-y divide-[#07111F]/10">
                {checkout.items.map((item) => (
                  <article
                    key={item.id}
                    className="flex items-center gap-4 py-5 first:pt-0 last:pb-0"
                  >
                    <Link
                      href={`/shop/${item.slug}`}
                      className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-[#F7F3EA] sm:size-24"
                    >
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="grid h-full place-items-center">
                          <Package className="size-6 text-[#07111F]/30" />
                        </div>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/shop/${item.slug}`}
                        className="text-sm font-semibold transition hover:text-[#345995] sm:text-base"
                      >
                        {item.name}
                      </Link>

                      <p className="mt-2 text-xs text-[#07111F]/50">
                        Quantity: {item.quantity}
                      </p>

                      <p className="mt-1 text-xs text-[#07111F]/50">
                        {formatPrice(item.price)} each
                      </p>
                    </div>

                    <p className="shrink-0 text-sm font-semibold sm:text-base">
                      {formatPrice(
                        item.price * item.quantity,
                      )}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          </div>

          {/* Order summary */}
          <aside className="lg:sticky lg:top-[102px]">
            <div className="rounded-3xl border border-[#07111F]/10 bg-white/70 p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#07111F]/45">
                Your creative collection
              </p>

              <h2 className="mt-3 text-2xl font-semibold tracking-tight">
                Order summary
              </h2>

              <p className="mt-2 text-sm text-[#07111F]/50">
                {itemCount}{" "}
                {itemCount === 1 ? "item" : "items"}
              </p>

              <div className="mt-7 space-y-4 text-sm">
                <SummaryRow
                  label="Subtotal"
                  value={formatPrice(checkout.subtotal)}
                />

                <SummaryRow
                  label="Delivery"
                  value={
                    deliverySelected
                      ? formatPrice(checkout.shipping)
                      : "Not selected"
                  }
                />

                {checkout.discount > 0 && (
                  <SummaryRow
                    label="Discount"
                    value={`-${formatPrice(
                      checkout.discount,
                    )}`}
                  />
                )}
              </div>

              <hr className="my-7 border-[#07111F]/10" />

              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-semibold">
                  {deliverySelected
                    ? "Total"
                    : "Estimated total"}
                </span>

                <span className="text-2xl font-semibold tracking-tight">
                  {formatPrice(checkout.total)}
                </span>
              </div>

              {!deliverySelected && (
                <p className="mt-3 text-xs leading-6 text-[#07111F]/50">
                  Excludes delivery charges.
                </p>
              )}

              <button
                type="button"
                disabled
                className="mt-7 flex min-h-14 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-[#07111F] px-6 text-sm font-semibold text-white opacity-40"
              >
                Continue to payment
                <ArrowRight className="size-4" />
              </button>

              <p className="mt-3 text-center text-xs leading-6 text-[#07111F]/50">
                {deliverySelected
                  ? "Payment is not yet available."
                  : "Delivery must be confirmed before payment."}
              </p>

              <div className="mt-6 flex items-center gap-3 rounded-2xl bg-[#EAC435]/10 p-4">
                <Clock3 className="size-5 shrink-0 text-[#07111F]/60" />

                <div>
                  <p className="text-xs font-semibold">
                    Checkout session
                  </p>

                  <p className="mt-1 text-xs text-[#07111F]/60">
                    Expires at {expirationTime} WAT
                  </p>
                </div>
              </div>

              <Link
                href="/shop/cart"
                className="mt-6 flex items-center justify-center gap-2 text-xs font-medium text-[#07111F]/60 transition hover:text-[#07111F]"
              >
                <ArrowLeft className="size-3.5" />
                Return to cart
              </Link>
            </div>
          </aside>
        </div>

        {/* Brand signature */}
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

type SummaryRowProps = {
  label: string;
  value: string;
};

function SummaryRow({
  label,
  value,
}: SummaryRowProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[#07111F]/60">
        {label}
      </span>

      <span className="text-right font-medium">
        {value}
      </span>
    </div>
  );
}