import "server-only";

import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/prisma";
import { calculateShipping } from "@/lib/shipping";
import { VARIANT_CART_ENABLED } from "@/lib/cart-lines";

import {
  reserveOrderInventory,
  InventoryError,
} from "@/lib/inventory";

// ========================================
// CONFIGURATION
// ========================================

const MAX_DATABASE_INT = 2_147_483_647;
const MAX_QUANTITY_PER_PRODUCT = 20;
const RESERVATION_MINUTES = 30;

// ========================================
// ERROR HANDLING
// ========================================

export class OrderError extends Error {
  constructor(
    message: string,
    public status: number = 400,
  ) {
    super(message);
    this.name = "OrderError";
  }
}

// ========================================
// GENERATE ORDER NUMBER
// ========================================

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

// ========================================
// AMOUNT VALIDATION
// ========================================

function validateAmount(
  amount: number,
  allowZero = false,
) {
  if (
    !Number.isSafeInteger(amount) ||
    amount < (allowZero ? 0 : 1) ||
    amount > MAX_DATABASE_INT
  ) {
    throw new OrderError(
      "The order amount is invalid.",
      400,
    );
  }
}

// ========================================
// TYPES
// ========================================

type CreateOrderInput = {
  checkoutId: string;
  userId: string;
};

type ValidatedOrderItem = {
  productId: string;

  variantId: string | null;
  variantName: string | null;
  sku: string | null;

  productName: string;
  productSlug: string;
  productImage: string;

  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

// ========================================
// CREATE PENDING ORDER
// ========================================

export async function createPendingOrder({
  checkoutId,
  userId,
}: CreateOrderInput) {
  try {
    return await prisma.$transaction(
      async (tx) => {

        // ==================================
        // 1. RETRIEVE CHECKOUT
        // ==================================

        const checkout =
          await tx.checkoutSession.findFirst({
            where: {
              id: checkoutId,
              userId,
            },

            include: {
              address: true,

              items: {
                include: {
                  product: {
                    select: {
                      id: true,
                      name: true,
                      slug: true,
                      sku: true,
                      imageUrl: true,

                      price: true,
                      stock: true,
                      reservedStock: true,

                      status: true,
                      productType: true,
                      inventoryMode: true,
                    },
                  },

                  variant: {
                    select: {
                      id: true,
                      productId: true,
                      name: true,
                      sku: true,
                      imageUrl: true,

                      price: true,
                      stock: true,
                      reservedStock: true,
                      status: true,
                    },
                  },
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

        // ==================================
        // 2. VERIFY ADDRESS OWNERSHIP
        // ==================================

        if (checkout.address.userId !== userId) {
          throw new OrderError(
            "Invalid delivery address.",
            403,
          );
        }

        // Keep variant purchases disabled until
        // the payment integration is complete.

        if (
          !VARIANT_CART_ENABLED &&
          checkout.items.some(
            (item) =>
              item.variantId !== null ||
              item.product.productType === "VARIABLE",
          )
        ) {
          throw new OrderError(
            "Variant purchases are not available yet.",
            409,
          );
        }

        // ==================================
        // 3. PREVENT DUPLICATE ORDERS
        // ==================================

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

        // ==================================
        // 4. VALIDATE CHECKOUT STATUS
        // ==================================

        if (
          checkout.status !== "ACTIVE" ||
          checkout.expiresAt <= new Date()
        ) {
          throw new OrderError(
            "Your checkout has expired. Please return to your cart.",
            409,
          );
        }

        if (!checkout.items.length) {
          throw new OrderError(
            "Your checkout is empty.",
          );
        }

        // ==================================
        // 5. VALIDATE SHIPPING METHOD
        // ==================================

        if (
          checkout.shippingMethod !== "STANDARD" &&
          checkout.shippingMethod !== "EXPRESS"
        ) {
          throw new OrderError(
            "Please select a delivery method.",
          );
        }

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

        validateAmount(shipping.fee, true);

        if (shipping.fee !== checkout.shipping) {
          throw new OrderError(
            "Your delivery charges have changed. Please select your delivery method again.",
            409,
          );
        }

        // ==================================
        // 6. VALIDATE ORDER ITEMS
        // ==================================

        let subtotal = 0;

        const orderItems: ValidatedOrderItem[] = [];

        const quantitiesByProduct =
          new Map<string, number>();

        for (const item of checkout.items) {
          const product = item.product;

          if (product.status !== "PUBLISHED") {
            throw new OrderError(
              `${product.name} is no longer available.`,
              409,
            );
          }

          if (
            !Number.isSafeInteger(item.quantity) ||
            item.quantity < 1 ||
            item.quantity > MAX_QUANTITY_PER_PRODUCT
          ) {
            throw new OrderError(
              "Invalid product quantity.",
            );
          }

          // Enforce the maximum across all variants
          // belonging to the same parent product.

          const combinedQuantity =
            (quantitiesByProduct.get(product.id) ?? 0) +
            item.quantity;

          if (
            combinedQuantity >
            MAX_QUANTITY_PER_PRODUCT
          ) {
            throw new OrderError(
              `You can purchase a maximum of ${MAX_QUANTITY_PER_PRODUCT} units of ${product.name}.`,
            );
          }

          quantitiesByProduct.set(
            product.id,
            combinedQuantity,
          );

          // Default to simple-product information.

          let variantId: string | null = null;
          let variantName: string | null = null;

          let sku = product.sku;

          let unitPrice = product.price;

          let productImage = product.imageUrl;

          // ==================================
          // 7. RESOLVE VARIABLE PRODUCTS
          // ==================================

          if (product.productType === "VARIABLE") {

            if (!VARIANT_CART_ENABLED) {
              throw new OrderError(
                "Variant purchases are not available yet.",
                409,
              );
            }

            if (
              product.inventoryMode !== "VARIANT"
            ) {
              throw new OrderError(
                `${product.name} has an invalid inventory configuration.`,
                409,
              );
            }

            const variant = item.variant;

            if (
              !item.variantId ||
              !variant ||
              variant.id !== item.variantId ||
              variant.productId !== product.id
            ) {
              throw new OrderError(
                `Select a valid option for ${product.name}.`,
                409,
              );
            }

            if (variant.status !== "ACTIVE") {
              throw new OrderError(
                `${variant.name} is no longer available.`,
                409,
              );
            }

            variantId = variant.id;
            variantName = variant.name;

            sku = variant.sku;
            unitPrice = variant.price;

            productImage =
              variant.imageUrl || product.imageUrl;

          } else {

            // ==================================
            // 8. VALIDATE SIMPLE PRODUCTS
            // ==================================

            if (
              product.inventoryMode !== "PRODUCT" ||
              item.variantId
            ) {
              throw new OrderError(
                `${product.name} has an invalid inventory configuration.`,
                409,
              );
            }
          }

          const displayName = variantName
            ? `${product.name} — ${variantName}`
            : product.name;

          // ==================================
          // 9. VERIFY AUTHORITATIVE PRICE
          // ==================================

          validateAmount(unitPrice);

          if (unitPrice !== item.price) {
            throw new OrderError(
              `The price of ${displayName} has changed. Please recreate your checkout.`,
              409,
            );
          }

          const lineTotal =
            unitPrice * item.quantity;

          validateAmount(lineTotal);

          subtotal += lineTotal;

          validateAmount(subtotal);

          // Preserve product and variant snapshots.

          orderItems.push({
            productId: product.id,

            variantId,
            variantName,
            sku,

            productName: product.name,
            productSlug: product.slug,
            productImage,

            unitPrice,
            quantity: item.quantity,
            lineTotal,
          });
        }

        // ==================================
        // 10. CALCULATE FINAL TOTAL
        // ==================================

        const discount = 0;

        const total =
          subtotal +
          shipping.fee -
          discount;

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

        // ==================================
        // 11. RESERVATION EXPIRATION
        // ==================================

        const reservationExpiresAt = new Date(
          Date.now() +
            RESERVATION_MINUTES * 60 * 1000,
        );

        // ==================================
        // 12. LOCK CHECKOUT
        // ==================================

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

        // ==================================
        // 13. CREATE PENDING ORDER
        // ==================================

        const order = await tx.order.create({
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

            // The inventory service changes
            // NONE to RESERVED.
            inventoryStatus: "NONE",

            reservationExpiresAt: null,

            // Delivery snapshot.

            shippingMethod: shipping.method,
            shippingZone: shipping.zone,

            shippingFirstName:
              checkout.address.firstName,

            shippingLastName:
              checkout.address.lastName,

            shippingPhone:
              checkout.address.phone,

            shippingAddress1:
              checkout.address.address1,

            shippingAddress2:
              checkout.address.address2,

            shippingCity:
              checkout.address.city,

            shippingState:
              checkout.address.state,

            shippingCountry:
              checkout.address.country,

            postalCode:
              checkout.address.postalCode,

            // Product and variant snapshots.

            items: {
              create: orderItems,
            },
          },
        });

        // ==================================
        // 14. RESERVE ORDER INVENTORY
        // ==================================

        await reserveOrderInventory(
          tx,
          order.id,
          reservationExpiresAt,
        );

        // ==================================
        // 15. RETRIEVE UPDATED ORDER
        // ==================================

        // Return the updated order so that its
        // inventory status is RESERVED, not NONE.

        return tx.order.findUniqueOrThrow({
          where: {
            id: order.id,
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

    // ==================================
    // INVENTORY ERRORS
    // ==================================

    if (error instanceof InventoryError) {
      throw new OrderError(
        error.message,
        error.status,
      );
    }

    // ==================================
    // DATABASE ERRORS
    // ==================================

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

    if (
      errorCode === "P1001" ||
      errorCode === "P1002" ||
      errorCode === "P1017" ||
      errorCode === "ETIMEDOUT"
    ) {
      throw new OrderError(
        "Order processing is temporarily unavailable. Please try again.",
        503,
      );
    }

    throw error;
  }
}