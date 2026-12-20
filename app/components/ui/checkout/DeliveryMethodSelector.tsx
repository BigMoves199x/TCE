"use client";

import Link from "next/link";
import {
  Check,
  Loader2,
  MapPin,
  Truck,
  Zap,
  AlertCircle,
} from "lucide-react";
import {
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";

import { formatPrice } from "@/lib/format-price";

type DeliveryMethod = "STANDARD" | "EXPRESS";

type ShippingOption = {
  method: DeliveryMethod;
  label: string;
  description: string;
  fee: number;
};

type DeliveryMethodSelectorProps = {
  checkoutId: string;
  zoneLabel: string | null;
  options: ShippingOption[];
  selectedMethod: string | null;
};

export default function DeliveryMethodSelector({
  checkoutId,
  zoneLabel,
  options,
  selectedMethod,
}: DeliveryMethodSelectorProps) {
  const router = useRouter();

  const busyRef = useRef(false);

  const [isPending, startTransition] =
    useTransition();

  const [savingMethod, setSavingMethod] =
    useState<DeliveryMethod | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const [message, setMessage] =
    useState<string | null>(null);

  const busy = savingMethod !== null || isPending;

  async function selectMethod(
    method: DeliveryMethod,
  ) {
    if (busyRef.current || busy) {
      return;
    }

    busyRef.current = true;

    setError(null);
    setMessage(null);
    setSavingMethod(method);

    try {
      const response = await fetch(
        `/api/checkout/${checkoutId}/shipping`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            method,
          }),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error ??
            "Unable to update your delivery method.",
        );
      }

      setMessage("Delivery method confirmed.");

      startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to update delivery.",
      );
    } finally {
      busyRef.current = false;
      setSavingMethod(null);
    }
  }

  if (options.length === 0) {
    return (
      <div className="mt-6 rounded-2xl border border-[#EAC435]/40 bg-[#EAC435]/10 p-5">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 size-5 shrink-0" />

          <div>
            <p className="text-sm font-semibold">
              Delivery location not recognized
            </p>

            <p className="mt-2 text-sm leading-6 text-[#07111F]/60">
              We could not calculate a delivery fee for
              your selected address. Please confirm your
              city, state and country.
            </p>

            <Link
              href="/account/addresses?callbackUrl=%2Fshop%2Fcheckout"
              className="mt-4 inline-flex text-sm font-semibold text-[#345995] underline underline-offset-4"
            >
              Update delivery address
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6">
      {/* Delivery zone */}
      <div className="mb-5 flex items-center gap-3 rounded-xl bg-[#F7F3EA] px-4 py-3">
        <MapPin className="size-4 shrink-0 text-[#345995]" />

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#07111F]/45">
            Your delivery zone
          </p>

          <p className="mt-1 text-sm font-semibold">
            {zoneLabel}
          </p>
        </div>
      </div>

      {/* Delivery options */}
      <div
        role="group"
        aria-label="Delivery method"
        aria-busy={busy}
        className="space-y-3"
      >
        {options.map((option) => {
          const selected =
            selectedMethod === option.method;

          const saving =
            savingMethod === option.method;

          const Icon =
            option.method === "EXPRESS"
              ? Zap
              : Truck;

          return (
            <button
              key={option.method}
              type="button"
              disabled={busy}
              aria-pressed={selected}
              onClick={() => selectMethod(option.method)}
              className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition sm:items-center sm:p-5 ${
                selected
                  ? "border-[#008C70] bg-[#03CEA4]/[0.07]"
                  : "border-[#07111F]/10 bg-white/60 hover:border-[#345995]/50"
              } disabled:cursor-wait disabled:opacity-70`}
            >
              <div
                className={`grid size-10 shrink-0 place-items-center rounded-full ${
                  selected
                    ? "bg-[#03CEA4] text-[#07111F]"
                    : "bg-[#F7F3EA] text-[#07111F]/60"
                }`}
              >
                {saving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : selected ? (
                  <Check className="size-4" />
                ) : (
                  <Icon className="size-4" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">
                  {option.label}
                </p>

                <p className="mt-1 text-xs leading-5 text-[#07111F]/55">
                  {option.description}
                </p>
              </div>

              <span className="shrink-0 text-sm font-semibold sm:text-base">
                {formatPrice(option.fee)}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-[#FB4D3D]/20 bg-[#FB4D3D]/10 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {message && !error && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 text-xs font-medium text-[#008C70]"
        >
          <Check className="size-4" />
          {message}
        </div>
      )}

      <p className="mt-5 text-xs leading-6 text-[#07111F]/50">
        One delivery fee applies to your entire order.
        Delivery charges are calculated automatically
        from your selected address.
      </p>
    </div>
  );
}