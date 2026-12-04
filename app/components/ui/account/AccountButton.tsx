
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import {
  UserRound,
  ChevronDown,
  Package,
  LogOut,
  Loader2,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";

export default function AccountButton() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const accountRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  const user = session?.user;
  const isAdmin = user?.role === "ADMIN";

  useEffect(() => {
    function handleOutsideClick(event: PointerEvent) {
      if (!accountRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setError("");

    try {
      await signOut({ redirectTo: "/" });
    } catch {
      setError("Unable to sign out. Please try again.");
      setLoggingOut(false);
    }
  }

  const linkClasses =
    "flex min-h-11 items-center gap-3 rounded-lg px-3 text-xs font-medium text-[#07111F]/75 transition-colors hover:bg-[#07111F]/5 hover:text-[#07111F]";

  if (status === "loading") {
    return (
      <div className="grid size-11 place-items-center">
        <Loader2 className="size-4 animate-spin text-[#07111F]/40" />
      </div>
    );
  }

  if (!user) {
    return (
      <Link
        href="/sign-in"
        aria-label="Sign in to your account"
        className="group inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full px-2 text-[#07111F] transition-colors hover:bg-[#07111F]/5 sm:px-3"
      >
        <UserRound className="size-5" strokeWidth={1.5} />

        <span className="hidden whitespace-nowrap text-xs font-semibold xl:inline">
          Sign in
        </span>
      </Link>
    );
  }

  return (
    <div ref={accountRef} className="relative shrink-0">
      <button
        type="button"
        aria-label="Open account options"
        aria-expanded={open}
        aria-controls="account-dropdown"
        onClick={() => setOpen((current) => !current)}
        className={`relative inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-2 transition-colors sm:px-3 ${
          open
            ? "bg-[#07111F]/5"
            : "hover:bg-[#07111F]/5"
        }`}
      >
        <span className="relative">
          <UserRound className="size-5" strokeWidth={1.5} />

          <span className="absolute -right-1 -top-1 size-2 rounded-full border border-[#F7F3EA] bg-[#03CEA4]" />
        </span>

        <span className="hidden whitespace-nowrap text-xs font-semibold xl:inline">
          Account
        </span>

        <ChevronDown
          className={`hidden size-3 text-[#07111F]/50 transition-transform sm:block ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          id="account-dropdown"
          className="absolute right-0 top-full z-[60] w-[260px] max-w-[calc(100vw-32px)] pt-4"
        >
          <div className="overflow-hidden rounded-2xl border border-[#07111F]/10 bg-[#F7F3EA] p-2 shadow-[0_20px_60px_rgba(7,17,31,0.15)]">
            <div className="flex items-center gap-3 px-3 py-4">
              <div className="grid size-11 shrink-0 place-items-center rounded-full bg-[#07111F] text-white">
                {isAdmin ? (
                  <ShieldCheck className="size-5" strokeWidth={1.5} />
                ) : (
                  <UserRound className="size-5" strokeWidth={1.5} />
                )}
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {user.name || "Explorer"}
                </p>

                <p className="mt-1 truncate text-[10px] text-[#07111F]/50">
                  {user.email}
                </p>
              </div>
            </div>

            {isAdmin && (
              <>
                <div className="mx-3 mb-2 flex items-center gap-2 rounded-lg bg-[#03CEA4]/10 px-3 py-2">
                  <span className="size-1.5 rounded-full bg-[#03CEA4]" />

                  <span className="text-[10px] font-semibold uppercase tracking-wider">
                    Administrator
                  </span>
                </div>

                <Link
                  href="/admin/products"
                  onClick={() => setOpen(false)}
                  className={linkClasses}
                >
                  <Package className="size-4" strokeWidth={1.5} />

                  Manage products

                  <ArrowUpRight className="ml-auto size-3" />
                </Link>
              </>
            )}

            <div className="my-2 border-t border-[#07111F]/10" />

            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className={linkClasses}
            >
              <UserRound className="size-4" strokeWidth={1.5} />
              My account
            </Link>

            <div className="my-2 border-t border-[#07111F]/10" />

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-xs font-semibold text-[#CA1551] transition-colors hover:bg-[#CA1551]/5 disabled:opacity-50"
            >
              {loggingOut ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LogOut className="size-4" strokeWidth={1.5} />
              )}

              {loggingOut ? "Signing out..." : "Sign out"}
            </button>

            {error && (
              <p role="alert" className="px-3 py-2 text-xs text-[#CA1551]">
                {error}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
