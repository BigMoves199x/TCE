import "server-only";

import { paystackGateway } from "@/lib/payments/paystack";
import { opayGateway } from "@/lib/payments/opay";

import {
  PaymentGatewayError,
  type PaymentProvider,
  type PaymentGateway,
} from "@/lib/payments/types";

export function getPaymentGateway(
  provider: PaymentProvider,
): PaymentGateway {
  switch (provider) {
    case "PAYSTACK":
      return paystackGateway;

    case "OPAY":
      return opayGateway;

    default:
      throw new PaymentGatewayError(
        "Unsupported payment provider.",
        provider,
        400,
      );
  }
}