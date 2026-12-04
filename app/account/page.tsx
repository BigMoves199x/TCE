
import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  ArrowUpRight,
  ArrowRight,
  Package,
  PackageOpen,
  MapPin,
  UserRound,
  Settings,
  Sparkles,
} from "lucide-react";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format-price";

export const metadata: Metadata = {
  title: "My Account | The Creative Explorer",
  description: "Manage your TCE account and purchases.",
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/sign-in?callbackUrl=%2Faccount");
  }

  const userId = session.user.id;

  const [customer, orderCount, addressCount, recentOrders] =
    await Promise.all([
      prisma.user.findUnique({
        where: {
          id: userId,
        },
        select: {
          name: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      }),

      prisma.order.count({
        where: {
          userId,
        },
      }),

      prisma.address.count({
        where: {
          userId,
        },
      }),

      prisma.order.findMany({
        where: {
          userId,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 3,
        select: {
          id: true,
          orderNumber: true,
          total: true,
          paymentStatus: true,
          fulfillmentStatus: true,
          createdAt: true,
        },
      }),
    ]);

  if (!customer) {
    redirect("/sign-in");
  }

  const firstName =
    customer.firstName ||
    customer.name?.trim().split(/\s+/)[0] ||
    "Explorer";

  return (
    <div className="space-y-7">

      {/* WELCOME SECTION */}

      <section className="relative overflow-hidden rounded-[1.75rem] border border-[#07111F]/10 bg-[#EEE8DB] p-6 sm:p-8">

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-16 size-64 rounded-full border border-[#07111F]/10"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-3 -top-8 size-48 rounded-full border border-[#07111F]/10"
        />

        <div className="relative flex items-start justify-between gap-4">

          <div>

            <div className="flex items-center gap-2">

              <span className="size-1.5 rounded-full bg-[#CA1551]" />

              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#07111F]/60">
                Your creative space
              </p>

            </div>

            <h1 className="mt-4 font-abril text-[clamp(2.5rem,4.5vw,4rem)] leading-[1.05] tracking-[-0.045em]">
              Hello, {firstName}
              <span className="text-[#CA1551]">.</span>
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-7 text-[#07111F]/65">
              A little space for everything that&apos;s yours.
              Manage your purchases, delivery details and
              creative journey with TCE.
            </p>

            <div className="mt-6 flex gap-1.5">

              <span className="h-1 w-9 rounded-full bg-[#EAC435]" />

              <span className="h-1 w-6 rounded-full bg-[#03CEA4]" />

              <span className="h-1 w-4 rounded-full bg-[#FB4D3D]" />

            </div>

          </div>

          <div className="hidden size-14 shrink-0 place-items-center rounded-full border border-[#07111F]/10 bg-[#F7F3EA] sm:grid">

            <Sparkles
              className="size-6 text-[#CA1551]"
              strokeWidth={1.4}
            />

          </div>

        </div>

      </section>

      {/* ACCOUNT STATISTICS */}

      <section className="grid grid-cols-2 gap-3 sm:gap-5">

        <SummaryCard
          title="Total orders"
          value={orderCount}
          href="/account/orders"
          linkLabel="View orders"
          icon={<Package className="size-5" strokeWidth={1.5} />}
          accent="#345995"
        />

        <SummaryCard
          title="Saved addresses"
          value={addressCount}
          href="/account/addresses"
          linkLabel="Manage addresses"
          icon={<MapPin className="size-5" strokeWidth={1.5} />}
          accent="#087D65"
        />

      </section>

      {/* RECENT ORDERS */}

      <section className="overflow-hidden rounded-2xl border border-[#07111F]/10 bg-white/40">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#07111F]/10 p-5 sm:px-6">

          <div>
            <h2 className="text-base font-semibold">
              Recent orders
            </h2>

            <p className="mt-1 text-xs text-[#07111F]/55">
              Keep track of your latest purchases.
            </p>
          </div>

          <Link
            href="/account/orders"
            className="group inline-flex items-center gap-2 text-xs font-medium text-[#345995] hover:text-[#CA1551]"
          >
            View all

            <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>

        </div>

        {recentOrders.length === 0 ? (

          <div className="flex flex-col items-center px-6 py-12 text-center">

            <div className="grid size-16 place-items-center rounded-2xl bg-[#EEE8DB]">

              <PackageOpen
                className="size-7 text-[#07111F]/60"
                strokeWidth={1.3}
              />

            </div>

            <h3 className="mt-5 font-abril text-2xl tracking-tight">
              Your collection awaits.
            </h3>

            <p className="mt-3 max-w-xs text-xs leading-6 text-[#07111F]/60">
              You haven&apos;t placed an order yet.
              Discover art, creative tools and something
              worth making your own.
            </p>

            <Link
              href="/shop"
              className="group mt-6 inline-flex min-h-11 items-center justify-center gap-3 rounded-xl bg-[#07111F] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#345995]"
            >
              Explore the shop

              <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>

          </div>

        ) : (

          <div className="divide-y divide-[#07111F]/10">

            {recentOrders.map((order) => (

              <Link
                key={order.id}
                href={`/account/orders/${order.id}`}
                className="group flex flex-wrap items-center justify-between gap-4 p-5 transition-colors hover:bg-[#EEE8DB]/50 sm:px-6"
              >

                <div className="flex items-center gap-3">

                  <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#345995]/10 text-[#345995]">

                    <Package
                      className="size-5"
                      strokeWidth={1.5}
                    />

                  </div>

                  <div>

                    <p className="text-sm font-semibold">
                      #{order.orderNumber}
                    </p>

                    <p className="mt-1 text-[11px] text-[#07111F]/55">
                      {new Intl.DateTimeFormat("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        timeZone: "Africa/Lagos",
                      }).format(order.createdAt)}
                    </p>

                  </div>

                </div>

                <div className="flex items-center gap-3">

                  <PaymentStatus
                    status={order.paymentStatus}
                  />

                  <div className="text-right">

                    <p className="text-sm font-semibold">
                      {formatPrice(order.total)}
                    </p>

                    <p className="mt-1 text-[10px] capitalize text-[#07111F]/55">
                      {order.fulfillmentStatus.toLowerCase()}
                    </p>

                  </div>

                  <ArrowUpRight className="size-4 text-[#07111F]/40 group-hover:text-[#CA1551]" />

                </div>

              </Link>

            ))}

          </div>

        )}

      </section>

      {/* ACCOUNT QUICK ACTIONS */}

      <section>

        <h2 className="mb-4 text-base font-semibold">
          Manage your account
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">

          <QuickAction
            href="/account/profile"
            title="Personal details"
            description="Manage your name and contact information."
            icon={<UserRound className="size-5" strokeWidth={1.5} />}
            accent="#CA1551"
          />

          <QuickAction
            href="/account/addresses"
            title="Delivery addresses"
            description="Manage your saved delivery locations."
            icon={<MapPin className="size-5" strokeWidth={1.5} />}
            accent="#087D65"
          />

          <QuickAction
            href="/account/orders"
            title="Order history"
            description="Review your purchases and order status."
            icon={<Package className="size-5" strokeWidth={1.5} />}
            accent="#345995"
          />

          <QuickAction
            href="/account/settings"
            title="Account settings"
            description="Manage your account preferences."
            icon={<Settings className="size-5" strokeWidth={1.5} />}
            accent="#A17A13"
          />

        </div>

      </section>

      {/* CREATIVE COLLECTION BANNER */}

      <section className="relative isolate overflow-hidden rounded-[1.75rem] bg-[#07111F] p-7 text-white sm:p-9">

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-20 size-72 rounded-full border border-white/10"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-16 size-56 rounded-full bg-[#345995]/20 blur-3xl"
        />

        <div className="relative max-w-lg">

          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#EAC435]">
            Explore. Create. Collect.
          </p>

          <h2 className="mt-4 font-abril text-3xl leading-[1.1] tracking-tight sm:text-4xl">
            Creativity belongs in your
            <span className="block text-[#03CEA4]">
              everyday life.
            </span>
          </h2>

          <p className="mt-4 max-w-sm text-xs leading-6 text-white/60">
            Discover original artwork, painting packs,
            creative materials and objects for curious minds.
          </p>

          <Link
            href="/shop"
            className="group mt-6 inline-flex items-center gap-3 text-xs font-semibold text-white hover:text-[#EAC435]"
          >
            Discover the collection

            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>

        </div>

      </section>

    </div>
  );
}

/* SUMMARY CARD */

type SummaryCardProps = {
  title: string;
  value: number;
  href: string;
  linkLabel: string;
  icon: ReactNode;
  accent: string;
};

function SummaryCard({
  title,
  value,
  href,
  linkLabel,
  icon,
  accent,
}: SummaryCardProps) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-[#07111F]/10 bg-white/50 p-4 transition-colors hover:border-[#07111F]/25 hover:bg-white/80 sm:p-6"
    >

      <div className="flex items-center justify-between gap-2">

        <p className="text-xs font-medium text-[#07111F]/60">
          {title}
        </p>

        <span
          className="grid size-9 shrink-0 place-items-center rounded-xl sm:size-11"
          style={{
            backgroundColor: `${accent}12`,
            color: accent,
          }}
        >
          {icon}
        </span>

      </div>

      <p className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
        {value}
      </p>

      <div
        className="mt-4 flex items-center gap-2 text-[11px] font-medium"
        style={{ color: accent }}
      >
        {linkLabel}

        <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </div>

    </Link>
  );
}

/* QUICK ACTION */

type QuickActionProps = {
  href: string;
  title: string;
  description: string;
  icon: ReactNode;
  accent: string;
};

function QuickAction({
  href,
  title,
  description,
  icon,
  accent,
}: QuickActionProps) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-2xl border border-[#07111F]/10 bg-white/40 p-4 transition-colors hover:bg-[#EEE8DB] sm:p-5"
    >

      <span
        className="grid size-11 shrink-0 place-items-center rounded-xl"
        style={{
          color: accent,
          backgroundColor: `${accent}12`,
        }}
      >
        {icon}
      </span>

      <div className="min-w-0 flex-1">

        <h3 className="text-xs font-semibold sm:text-sm">
          {title}
        </h3>

        <p className="mt-1.5 text-[11px] leading-5 text-[#07111F]/55">
          {description}
        </p>

      </div>

      <ArrowUpRight className="size-4 shrink-0 text-[#07111F]/40 transition-colors group-hover:text-[#CA1551]" />

    </Link>
  );
}

/* PAYMENT STATUS */

function PaymentStatus({
  status,
}: {
  status: string;
}) {
  const styles: Record<string, string> = {
    PAID: "bg-[#03CEA4]/10 text-[#087D65]",
    PENDING: "bg-[#EAC435]/20 text-[#80600B]",
    FAILED: "bg-[#FB4D3D]/10 text-[#B82D20]",
    REFUNDED: "bg-[#345995]/10 text-[#345995]",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-medium capitalize ${
        styles[status] ||
        "bg-[#07111F]/5 text-[#07111F]/60"
      }`}
    >
      {status.toLowerCase()}
    </span>
  );
}
