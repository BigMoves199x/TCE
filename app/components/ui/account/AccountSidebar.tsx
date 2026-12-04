
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  MapPin,
  UserRound,
  Settings,
  ArrowUpRight,
} from "lucide-react";

import LogoutButton from "./LogoutButton";

const accountLinks = [
  {
    label: "Overview",
    href: "/account",
    icon: LayoutDashboard,
  },
  {
    label: "My orders",
    href: "/account/orders",
    icon: Package,
  },
  {
    label: "Addresses",
    href: "/account/addresses",
    icon: MapPin,
  },
  {
    label: "Personal details",
    href: "/account/profile",
    icon: UserRound,
  },
  {
    label: "Settings",
    href: "/account/settings",
    icon: Settings,
  },
];

type AccountSidebarProps = {
  name: string;
  email: string;
};

export default function AccountSidebar({
  name,
  email,
}: AccountSidebarProps) {
  const pathname = usePathname();

  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase() || "E";

  return (
    <aside className="min-w-0 lg:sticky lg:top-[102px] lg:self-start">

      <div className="overflow-hidden rounded-2xl border border-[#07111F]/10 bg-white/40">

        {/* CUSTOMER IDENTITY */}

        <div className="hidden border-b border-[#07111F]/10 p-5 lg:block">

          <div className="flex items-center gap-3">

            <div className="grid size-12 shrink-0 place-items-center rounded-full bg-[#07111F] text-sm font-semibold text-white">
              {initials}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {name}
              </p>

              <p className="mt-1 truncate text-[11px] text-[#07111F]/55">
                {email}
              </p>
            </div>

          </div>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#03CEA4]/10 px-3 py-1.5">

            <span className="size-1.5 rounded-full bg-[#087D65]" />

            <span className="text-[10px] font-medium text-[#087D65]">
              TCE Explorer
            </span>

          </div>

        </div>

        {/* ACCOUNT NAVIGATION */}

        <nav
          aria-label="Account navigation"
          className="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:p-3"
        >
          {accountLinks.map((item) => {
            const Icon = item.icon;

            const active =
              item.href === "/account"
                ? pathname === item.href
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#EEE8DB] text-[#07111F]"
                    : "text-[#07111F]/65 hover:bg-[#07111F]/5 hover:text-[#07111F]"
                }`}
              >
                <Icon
                  className={`size-[17px] ${
                    active
                      ? "text-[#CA1551]"
                      : "text-[#07111F]/45"
                  }`}
                  strokeWidth={1.6}
                />

                <span className="whitespace-nowrap">
                  {item.label}
                </span>

                {active && (
                  <span className="ml-auto hidden size-1.5 rounded-full bg-[#CA1551] lg:block" />
                )}

              </Link>
            );
          })}
        </nav>

        {/* LOGOUT */}

        <div className="border-t border-[#07111F]/10 p-3">
          <LogoutButton theme="light" />
        </div>

      </div>

      {/* SHOP LINK */}

      <Link
        href="/shop"
        className="group mt-4 hidden items-center justify-between rounded-2xl border border-[#07111F]/10 p-4 transition-colors hover:bg-[#EEE8DB] lg:flex"
      >
        <div>
          <p className="text-xs font-semibold">
            Keep exploring
          </p>

          <p className="mt-1 text-[11px] text-[#07111F]/55">
            Discover the TCE shop.
          </p>
        </div>

        <ArrowUpRight
          className="size-4 text-[#345995] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          strokeWidth={1.5}
        />

      </Link>

    </aside>
  );
}
