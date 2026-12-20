import "server-only";

import {
  PaymentGatewayError,
  type PaymentGateway,
} from "@/lib/payments/types";

export const opayGateway: PaymentGateway = {
  async initialize() {
    throw new PaymentGatewayError(
      "OPay payment initialization is not configured.",
      "OPAY",
      503,
    );
  },

  async verify() {
    throw new PaymentGatewayError(
      "OPay payment verification is not configured.",
      "OPAY",
      503,
    );
  },
};