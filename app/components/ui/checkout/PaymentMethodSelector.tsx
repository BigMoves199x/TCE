"use client";
import { useRef, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";

export default function PaymentMethodSelector({
  checkoutId,
  enabled,
  pending = false,
}: {
  checkoutId: string;
  enabled: boolean;
  pending?: boolean;
}) {
  const busy = useRef(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function pay() {
    if (!enabled || busy.current) return;
    busy.current = true;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `/api/checkout/${encodeURIComponent(checkoutId)}/payment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ provider: "PAYSTACK" }),
        },
      );
      const result = await response.json();
      if (!response.ok || !result.success || !result.authorizationUrl)
        throw new Error(result.error || "Unable to continue to payment.");
      const url = new URL(result.authorizationUrl);
      if (
        url.origin !== "https://checkout.paystack.com" ||
        url.username ||
        url.password
      )
        throw new Error("Invalid payment URL.");
      window.location.assign(url.href);
      return;
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to continue to payment.",
      );
      busy.current = false;
      setLoading(false);
    }
  }
  return (
    <div className="mt-7 space-y-3">
      <p className="text-sm font-semibold">Payment method</p>
      <div className="rounded-xl border border-[#03CEA4] bg-white p-4 text-sm">
        <strong>Paystack</strong>
        <p className="mt-1 text-xs">Secure hosted checkout · Test mode</p>
      </div>
      <div className="rounded-xl border border-[#07111F]/10 p-4 text-sm opacity-60">
        <strong>OPay</strong>
        <p className="mt-1 text-xs">Not yet configured</p>
      </div>
      <button
        type="button"
        disabled={!enabled || loading}
        onClick={pay}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#07111F] px-6 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        {loading ? <Loader2 className="size-4 animate-spin" /> : null}
        {loading
          ? "Preparing payment..."
          : pending
            ? "Resume existing payment"
            : "Continue to payment"}
        <ArrowRight className="size-4" />
      </button>
      {!enabled && <p className="text-xs">Confirm delivery before payment.</p>}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
