import "server-only";

import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

import { z } from "zod";

import {
  getPaymentMode,
  getPaystackSecretKey,
  getPaymentCallbackUrl,
  isProviderEnabled,
} from "@/lib/payments/config";

import {
  PaymentGatewayError,
  type PaymentGateway,
  type GatewayPaymentStatus,
  type InitializePaymentInput,
  type InitializePaymentResult,
  type VerifyPaymentResult,
} from "@/lib/payments/types";

const PAYSTACK_BASE_URL = "https://api.paystack.co";

const REQUEST_TIMEOUT = 15_000;
const MAX_DATABASE_INT = 2_147_483_647;

const referenceSchema = z
  .string()
  .min(1)
  .max(191)
  .regex(/^[a-zA-Z0-9.=-]+$/);

const initializeSchema = z.object({
  status: z.literal(true),
  data: z.object({
    authorization_url: z.string().url(),
    access_code: z.string().min(1),
    reference: referenceSchema,
  }),
});

const verifySchema = z.object({
  status: z.literal(true),
  data: z.object({
    domain: z.enum(["test", "live"]),
    status: z.string(),
    reference: referenceSchema,
    amount: z.number().int().nonnegative(),
    currency: z.string(),
    paid_at: z.string().nullable().optional(),
  }),
});

async function paystackRequest(
  path: string,
  options: RequestInit = {},
): Promise<unknown> {
  const secretKey = getPaystackSecretKey();

  let response: Response;

  try {
    response = await fetch(
      `${PAYSTACK_BASE_URL}${path}`,
      {
        ...options,

        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },

        cache: "no-store",
        redirect: "error",

        signal: AbortSignal.timeout(
          REQUEST_TIMEOUT,
        ),
      },
    );
  } catch {
    throw new PaymentGatewayError(
      "Unable to connect to Paystack. Payment status may require reconciliation.",
      "PAYSTACK",
      503,
    );
  }

  let result: unknown;

  try {
    result = await response.json();
  } catch {
    throw new PaymentGatewayError(
      "Paystack returned an invalid response.",
      "PAYSTACK",
    );
  }

  if (!response.ok) {
    console.error("[PAYSTACK_REQUEST_ERROR]", {
      status: response.status,
    });

    throw new PaymentGatewayError(
      "Paystack could not complete the request.",
      "PAYSTACK",
    );
  }

  return result;
}

function normalizePaymentStatus(
  status: string,
): GatewayPaymentStatus {
  switch (status.toLowerCase()) {
    case "success":
      return "SUCCESSFUL";

    case "pending":
    case "ongoing":
    case "abandoned":
      return "PENDING";

    case "processing":
    case "queued":
      return "PROCESSING";

    case "failed":
      return "FAILED";

    default:
      return "UNKNOWN";
  }
}

export async function initializePaystackPayment(
  input: InitializePaymentInput,
): Promise<InitializePaymentResult> {
  if (!isProviderEnabled("PAYSTACK")) {
    throw new PaymentGatewayError(
      "Paystack payments are currently unavailable.",
      "PAYSTACK",
      503,
    );
  }

  if (
    !Number.isSafeInteger(input.amount) ||
    input.amount <= 0 ||
    input.amount > MAX_DATABASE_INT
  ) {
    throw new PaymentGatewayError(
      "Invalid payment amount.",
      "PAYSTACK",
      400,
    );
  }

  if (input.currency !== "NGN") {
    throw new PaymentGatewayError(
      "Unsupported payment currency.",
      "PAYSTACK",
      400,
    );
  }

  if (
    !referenceSchema.safeParse(input.reference).success ||
    !z.string().email().safeParse(input.email).success
  ) {
    throw new PaymentGatewayError(
      "Invalid payment information.",
      "PAYSTACK",
      400,
    );
  }

  const result = await paystackRequest(
    "/transaction/initialize",
    {
      method: "POST",

      body: JSON.stringify({
        email: input.email,
        amount: String(input.amount),
        currency: input.currency,
        reference: input.reference,

        callback_url:
          getPaymentCallbackUrl("PAYSTACK"),

        metadata: JSON.stringify({
          orderId: input.orderId,
          orderNumber: input.orderNumber,
          source: "TCE_STORE",
        }),
      }),
    },
  );

  const parsed = initializeSchema.safeParse(result);

  if (!parsed.success) {
    throw new PaymentGatewayError(
      "Unable to initialize Paystack payment.",
      "PAYSTACK",
    );
  }

  const data = parsed.data.data;

  if (data.reference !== input.reference) {
    throw new PaymentGatewayError(
      "Paystack payment reference mismatch.",
      "PAYSTACK",
    );
  }

  const authorizationUrl = new URL(
    data.authorization_url,
  );

  if (
    authorizationUrl.origin !==
      "https://checkout.paystack.com" ||
    authorizationUrl.username ||
    authorizationUrl.password
  ) {
    throw new PaymentGatewayError(
      "Invalid Paystack checkout URL.",
      "PAYSTACK",
    );
  }

  return {
    provider: "PAYSTACK",
    reference: data.reference,
    authorizationUrl: data.authorization_url,
    providerReference: data.reference,
  };
}

export async function verifyPaystackPayment(
  reference: string,
): Promise<VerifyPaymentResult> {
  if (!referenceSchema.safeParse(reference).success) {
    throw new PaymentGatewayError(
      "Invalid payment reference.",
      "PAYSTACK",
      400,
    );
  }

  const result = await paystackRequest(
    `/transaction/verify/${encodeURIComponent(reference)}`,
    {
      method: "GET",
    },
  );

  const parsed = verifySchema.safeParse(result);

  if (!parsed.success) {
    throw new PaymentGatewayError(
      "Unable to verify Paystack payment.",
      "PAYSTACK",
    );
  }

  const data = parsed.data.data;

  if (data.reference !== reference) {
    throw new PaymentGatewayError(
      "Payment verification reference mismatch.",
      "PAYSTACK",
    );
  }

  if (data.domain !== getPaymentMode()) {
    throw new PaymentGatewayError(
      "Payment environment mismatch.",
      "PAYSTACK",
    );
  }

  const paidAt = data.paid_at
    ? new Date(data.paid_at)
    : null;

  return {
    provider: "PAYSTACK",
    reference: data.reference,
    providerReference: data.reference,
    amount: data.amount,
    currency: data.currency,

    status: normalizePaymentStatus(data.status),
    gatewayStatus: data.status,

    paidAt:
      paidAt && !Number.isNaN(paidAt.getTime())
        ? paidAt
        : null,
  };
}

/*
 * Constant-time signature comparison.
 */

function compareSignature(
  expected: Buffer,
  received: string,
): boolean {
  if (!/^[a-fA-F0-9]{128}$/.test(received)) {
    return false;
  }

  const signature = Buffer.from(received, "hex");

  return (
    expected.length === signature.length &&
    timingSafeEqual(expected, signature)
  );
}

/*
 * Validate Paystack webhook signatures using
 * the original, unmodified request body.
 */

export function verifyPaystackWebhookSignature(
  rawBody: Buffer,
  headers: Headers,
): boolean {
  const modernSignature = headers.get(
    "paystack-signature",
  );

  if (modernSignature !== null) {
    const secret =
      process.env.PAYSTACK_WEBHOOK_SECRET?.trim();

    if (!secret || !secret.startsWith("whsec_")) {
      return false;
    }

    const fields = modernSignature
      .split(",")
      .map((field) => field.trim());

    const timestamps = fields.filter((field) =>
      field.startsWith("t="),
    );

    if (timestamps.length !== 1) {
      return false;
    }

    const timestamp = timestamps[0].slice(2);

    if (!/^\d+$/.test(timestamp)) {
      return false;
    }

    const signedAt = Number(timestamp);

    const now = Math.floor(Date.now() / 1000);

    if (
      !Number.isSafeInteger(signedAt) ||
      Math.abs(now - signedAt) > 300
    ) {
      return false;
    }

    const expected = createHmac("sha512", secret)
      .update(`${timestamp}.`)
      .update(rawBody)
      .digest();

    const signatures = fields
      .filter((field) => field.startsWith("v1="))
      .map((field) => field.slice(3));

    return signatures.some((value) => {
      const separator = value.indexOf(":");

      if (separator < 1) {
        return false;
      }

      const keyId = value.slice(0, separator);
      const signature = value.slice(separator + 1);

      return (
        keyId.startsWith("whk_") &&
        compareSignature(expected, signature)
      );
    });
  }

  /*
   * Legacy Paystack webhook signature.
   */

  const legacySignature = headers.get(
    "x-paystack-signature",
  );

  if (!legacySignature) {
    return false;
  }

  const expected = createHmac(
    "sha512",
    getPaystackSecretKey(),
  )
    .update(rawBody)
    .digest();

  return compareSignature(
    expected,
    legacySignature,
  );
}

export const paystackGateway: PaymentGateway = {
  initialize: initializePaystackPayment,
  verify: verifyPaystackPayment,
};