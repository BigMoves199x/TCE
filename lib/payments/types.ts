export type PaymentProvider = "PAYSTACK" | "OPAY";

export type PaymentCurrency = "NGN";

export type PaymentMode = "test" | "live";

export type GatewayPaymentStatus =
  | "SUCCESSFUL"
  | "PENDING"
  | "PROCESSING"
  | "FAILED"
  | "CANCELLED"
  | "EXPIRED"
  | "REFUNDED"
  | "UNKNOWN";

export type InitializePaymentInput = {
  orderId: string;
  orderNumber: string;
  reference: string;
  email: string;
  amount: number;
  currency: PaymentCurrency;
};

export type InitializePaymentResult = {
  provider: PaymentProvider;
  reference: string;
  authorizationUrl: string;
  providerReference?: string;
};

export type VerifyPaymentResult = {
  provider: PaymentProvider;
  reference: string;
  providerReference?: string;
  amount: number;
  currency: string;
  status: GatewayPaymentStatus;
  gatewayStatus: string;
  paidAt: Date | null;
};

export interface PaymentGateway {
  initialize(
    input: InitializePaymentInput,
  ): Promise<InitializePaymentResult>;

  verify(
    reference: string,
  ): Promise<VerifyPaymentResult>;
}

export class PaymentGatewayError extends Error {
  constructor(
    message: string,
    public provider: PaymentProvider,
    public status: number = 502,
  ) {
    super(message);
    this.name = "PaymentGatewayError";
  }
}