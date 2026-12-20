import "server-only";

import type {
  PaymentMode,
  PaymentProvider,
} from "@/lib/payments/types";

export function getPaymentMode(): PaymentMode {
  const mode = process.env.PAYMENT_MODE;

  if (mode !== "test" && mode !== "live") {
    throw new Error("Invalid PAYMENT_MODE configuration.");
  }

  return mode;
}

export function getAppUrl(): string {
  const value = process.env.APP_URL;

  if (!value) {
    throw new Error("APP_URL is not configured.");
  }

  const url = new URL(value);

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Invalid APP_URL protocol.");
  }

  if (url.username || url.password) {
    throw new Error("Invalid APP_URL credentials.");
  }

  if (
    getPaymentMode() === "live" &&
    url.protocol !== "https:"
  ) {
    throw new Error("Live payments require HTTPS.");
  }

  return url.origin;
}

export function isProviderEnabled(
  provider: PaymentProvider,
): boolean {
  switch (provider) {
    case "PAYSTACK":
      return process.env.PAYSTACK_ENABLED === "true";

    case "OPAY":
      return process.env.OPAY_ENABLED === "true";

    default:
      return false;
  }
}

export function getPaystackSecretKey(): string {
  const secret = process.env.PAYSTACK_SECRET_KEY?.trim();

  if (!secret) {
    throw new Error(
      "PAYSTACK_SECRET_KEY is not configured.",
    );
  }

  const mode = getPaymentMode();

  const expectedPrefix =
    mode === "live" ? "sk_live_" : "sk_test_";

  if (!secret.startsWith(expectedPrefix)) {
    throw new Error(
      "Paystack secret key does not match PAYMENT_MODE.",
    );
  }

  return secret;
}

export function getPaymentCallbackUrl(
  provider: PaymentProvider,
): string {
  const appUrl = getAppUrl();

  return `${appUrl}/api/payments/${provider.toLowerCase()}/verify`;
}