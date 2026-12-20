import "server-only";

import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/prisma";
import { calculateShipping } from "@/lib/shipping";
import {
  reserveInventory,
  InventoryError,
} from "@/lib/inventory";

const MAX_DATABASE_INT = 2_147_483_647;
const RESERVATION_MINUTES = 30;

export class OrderError extends Error {
  constructor(
    message: string,
    public status: number = 400,
  ) {
    super(message);
    this.name = "OrderError";
  }
}

function generateOrderNumber() {
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(new Date())
    .split("/")
    .reverse()
    .join("");

  const reference = randomUUID()
    .replace(/-/g, "")
    .slice(0, 12)
    .toUpperCase();

  return `TCE-${date}-${reference}`;
}

function validateAmount(amount: number) {
  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    amount > MAX_DATABASE_INT
  ) {
    throw new OrderError(
      "The order amount is invalid.",
      400,
    );
  }
}

type CreateOrderInput = {
  checkoutId: string;
  userId: string;
};

export async function createPendingOrder({
  checkoutId,
  userId,
}: CreateOrderInput) {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const checkout = await tx.checkoutSession.findFirst({
          where: {
            id: checkoutId,
            userId,
          },
          include: {
            address: true,
            items: {
              include: {
                product: true,
              },
            },
            order: true,
          },
        });

        if (!checkout) {
          throw new OrderError(
            "Checkout session not found.",
            404,
          );
        }

        /*
         * Prevent duplicate orders.
         * Existing pending orders can be reused.
         */

        if (checkout.order) {
          const existingOrder = checkout.order;

          if (
            existingOrder.userId === userId &&
            existingOrder.paymentStatus === "PENDING" &&
            existingOrder.inventoryStatus === "RESERVED" &&
            existingOrder.fulfillmentStatus === "PENDING" &&
            checkout.status === "PAYMENT_PENDING" &&
            existingOrder.reservationExpiresAt &&
            existingOrder.reservationExpiresAt > new Date()
          ) {
            return existingOrder;
          }

          throw new OrderError(
            "This checkout already has an order. Please review your order history.",
            409,
          );
        }

        if (
          checkout.status !== "ACTIVE" ||
          checkout.expiresAt <= new Date()
        ) {
          throw new OrderError(
            "Your checkout has expired. Please return to your cart.",
            409,
          );
        }

        if (checkout.address.userId !== userId) {
          throw new OrderError(
            "Invalid delivery address.",
            403,
          );
        }

        if (
          checkout.shippingMethod !== "STANDARD" &&
          checkout.shippingMethod !== "EXPRESS"
        ) {
          throw new OrderError(
            "Please select a delivery method.",
          );
        }

        /*
         * Recalculate delivery on the server.
         */

        const shipping = calculateShipping(
          {
            country: checkout.address.country,
            state: checkout.address.state,
            city: checkout.address.city,
          },
          checkout.shippingMethod,
        );

        if (!shipping) {
          throw new OrderError(
            "Delivery is unavailable for this address.",
          );
        }

        if (shipping.fee !== checkout.shipping) {
          throw new OrderError(
            "Your delivery charges have changed. Please select your delivery method again.",
            409,
          );
        }

        if (checkout.items.length === 0) {
          throw new OrderError(
            "Your checkout is empty.",
          );
        }

        /*
         * Revalidate product prices and quantities.
         */

        let subtotal = 0;

        const orderItems = checkout.items.map((item) => {
          const product = item.product;

          if (product.status !== "PUBLISHED") {
            throw new OrderError(
              `${product.name} is no longer available.`,
              409,
            );
          }

          if (product.price !== item.price) {
            throw new OrderError(
              `The price of ${product.name} has changed. Please recreate your checkout.`,
              409,
            );
          }

          if (
            !Number.isSafeInteger(item.quantity) ||
            item.quantity < 1 ||
            item.quantity > 20
          ) {
            throw new OrderError(
              "Invalid product quantity.",
            );
          }

          validateAmount(product.price);

          const lineTotal = product.price * item.quantity;

          validateAmount(lineTotal);

          subtotal += lineTotal;

          validateAmount(subtotal);

          return {
            productId: product.id,
            productName: product.name,
            productSlug: product.slug,
            productImage: product.imageUrl,
            unitPrice: product.price,
            quantity: item.quantity,
            lineTotal,
          };
        });

        /*
         * Discounts are disabled until a verified
         * promotion or coupon system is implemented.
         */

        const discount = 0;

        const total = subtotal + shipping.fee - discount;

        validateAmount(total);

        if (
          subtotal !== checkout.subtotal ||
          discount !== checkout.discount ||
          total !== checkout.total
        ) {
          throw new OrderError(
            "Your checkout total has changed. Please review your cart.",
            409,
          );
        }

        const reservationExpiresAt = new Date(
          Date.now() + RESERVATION_MINUTES * 60 * 1000,
        );

        /*
         * Lock the checkout against further changes.
         */

        const lockedCheckout =
          await tx.checkoutSession.updateMany({
            where: {
              id: checkout.id,
              userId,
              status: "ACTIVE",
              expiresAt: {
                gt: new Date(),
              },
            },
            data: {
              status: "PAYMENT_PENDING",
            },
          });

        if (lockedCheckout.count !== 1) {
          throw new OrderError(
            "Your checkout is no longer active.",
            409,
          );
        }

        /*
         * Reserve inventory atomically.
         */

        await reserveInventory(
          tx,
          orderItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        );

        /*
         * Create the pending order.
         * Delivery details are stored as a snapshot.
         */

        return tx.order.create({
          data: {
            orderNumber: generateOrderNumber(),

            userId,
            checkoutSessionId: checkout.id,

            subtotal,
            shippingFee: shipping.fee,
            discount,
            total,
            currency: "NGN",

            paymentStatus: "PENDING",
            fulfillmentStatus: "PENDING",

            inventoryStatus: "RESERVED",
            reservationExpiresAt,

            shippingMethod: shipping.method,
            shippingZone: shipping.zone,

            shippingFirstName: checkout.address.firstName,
            shippingLastName: checkout.address.lastName,
            shippingPhone: checkout.address.phone,

            shippingAddress1: checkout.address.address1,
            shippingAddress2: checkout.address.address2,
            shippingCity: checkout.address.city,
            shippingState: checkout.address.state,
            shippingCountry: checkout.address.country,
            postalCode: checkout.address.postalCode,

            items: {
              create: orderItems,
            },
          },
        });
      },
      {
        isolationLevel: "Serializable",
        maxWait: 5000,
        timeout: 15000,
      },
    );
  } catch (error) {
    if (error instanceof InventoryError) {
      throw new OrderError(error.message, 409);
    }

    const errorCode =
      typeof error === "object" &&
      error !== null &&
      "code" in error
        ? String(error.code)
        : null;

    if (
      errorCode === "P2034" ||
      errorCode === "P2002"
    ) {
      throw new OrderError(
        "Your order changed while being prepared. Please try again.",
        409,
      );
    }

    throw error;
  }
}