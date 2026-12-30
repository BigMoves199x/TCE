import { NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { VARIANT_CART_ENABLED } from "@/lib/cart-lines";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_QUANTITY_PER_PRODUCT = 20;
const MAX_CART_ITEMS = 100;
const MAX_DATABASE_INT = 2_147_483_647;
const CHECKOUT_EXPIRATION_MINUTES = 30;

// ==========================================
// REQUEST VALIDATION
// ==========================================

const checkoutSchema = z.object({
  addressId: z
    .string()
    .trim()
    .min(1, "A delivery address is required.")
    .max(191),

  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1).max(191),

        variantId: z
          .string()
          .trim()
          .min(1)
          .max(191)
          .nullable()
          .optional(),

        quantity: z
          .number()
          .int()
          .min(1)
          .max(MAX_QUANTITY_PER_PRODUCT),
      }).strict(),
    )
    .min(1, "Your cart is empty.")
    .max(MAX_CART_ITEMS),
}).strict();

// ==========================================
// TYPES
// ==========================================

type CheckoutLine = {
  productId: string;
  variantId: string | null;
  quantity: number;
};

type ValidatedCheckoutItem = {
  productId: string;
  variantId: string | null;
  variantName: string | null;
  sku: string | null;

  name: string;
  slug: string;
  imageUrl: string;

  price: number;
  quantity: number;
};

class CheckoutError extends Error {
  constructor(
    message: string,
    public status: number = 400,
    public productId?: string,
    public variantId?: string | null,
  ) {
    super(message);
    this.name = "CheckoutError";
  }
}

// ==========================================
// HELPERS
// ==========================================

function getLineKey(
  productId: string,
  variantId: string | null,
) {
  return JSON.stringify([productId, variantId]);
}

function getAvailableStock(
  stock: number,
  reservedStock: number,
) {
  return Math.max(0, stock - reservedStock);
}

function validPrice(price: number) {
  return (
    Number.isSafeInteger(price) &&
    price > 0 &&
    price <= MAX_DATABASE_INT
  );
}

// ==========================================
// CREATE CHECKOUT
// ==========================================

export async function POST(request: Request) {
  try {
    // 1. Authenticate customer.

    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          error: "You must be signed in to checkout.",
        },
        { status: 401 },
      );
    }

    const userId = session.user.id;

    // 2. Validate the request.

    const body: unknown = await request.json();
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid checkout information.",
          fields: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const { addressId, items } = parsed.data;

    // 3. Merge identical product/variant combinations.

    const mergedLines = new Map<string, CheckoutLine>();
    const quantityByProduct = new Map<string, number>();

    for (const item of items) {
      const variantId = item.variantId ?? null;

      const key = getLineKey(
        item.productId,
        variantId,
      );

      const existing = mergedLines.get(key);

      const combinedQuantity =
        (existing?.quantity ?? 0) + item.quantity;

      const totalProductQuantity =
        (quantityByProduct.get(item.productId) ?? 0) +
        item.quantity;

      if (
        totalProductQuantity >
        MAX_QUANTITY_PER_PRODUCT
      ) {
        throw new CheckoutError(
          `You can purchase a maximum of ${MAX_QUANTITY_PER_PRODUCT} units of each product per checkout.`,
          400,
          item.productId,
          variantId,
        );
      }

      quantityByProduct.set(
        item.productId,
        totalProductQuantity,
      );

      mergedLines.set(key, {
        productId: item.productId,
        variantId,
        quantity: combinedQuantity,
      });
    }

    const lines = Array.from(mergedLines.values());

    const productIds = Array.from(
      quantityByProduct.keys(),
    );

    // 4. Validate everything inside a transaction.

    const checkout = await prisma.$transaction(
      async (tx) => {

        // Verify address ownership.

        const address = await tx.address.findFirst({
          where: {
            id: addressId,
            userId,
          },
          select: {
            id: true,
          },
        });

        if (!address) {
          throw new CheckoutError(
            "The selected delivery address could not be found.",
            400,
          );
        }

        // Retrieve authoritative product information.

        const products = await tx.product.findMany({
          where: {
            id: {
              in: productIds,
            },
            status: "PUBLISHED",
          },

          select: {
            id: true,
            name: true,
            slug: true,
            sku: true,

            imageUrl: true,
            price: true,

            productType: true,
            inventoryMode: true,

            stock: true,
            reservedStock: true,

            variants: {
              where: {
                status: "ACTIVE",
              },

              select: {
                id: true,
                productId: true,
                name: true,
                sku: true,
                price: true,
                stock: true,
                reservedStock: true,
                imageUrl: true,
              },
            },
          },
        });

        if (products.length !== productIds.length) {
          throw new CheckoutError(
            "One or more products in your cart are no longer available.",
            409,
          );
        }

        const productsById = new Map(
          products.map((product) => [
            product.id,
            product,
          ]),
        );

        const validatedItems:
          ValidatedCheckoutItem[] = [];

        let subtotal = 0;

        // 5. Validate every individual cart line.

        for (const line of lines) {
          const product = productsById.get(
            line.productId,
          );

          if (!product) {
            throw new CheckoutError(
              "Product not found.",
              409,
              line.productId,
              line.variantId,
            );
          }

          const isVariable =
            product.productType === "VARIABLE";

          // Prevent variable products from falling
          // through to the old simple-product checkout.

          if (
            isVariable &&
            !VARIANT_CART_ENABLED
          ) {
            throw new CheckoutError(
              "Variant purchases are not available yet.",
              409,
              product.id,
              line.variantId,
            );
          }

          if (
            isVariable &&
            product.inventoryMode !== "VARIANT"
          ) {
            throw new CheckoutError(
              `${product.name} has an invalid inventory configuration.`,
              409,
              product.id,
              line.variantId,
            );
          }

          if (
            !isVariable &&
            product.inventoryMode !== "PRODUCT"
          ) {
            throw new CheckoutError(
              `${product.name} is currently unavailable.`,
              409,
              product.id,
            );
          }

          // Start with simple-product information.

          let variantId: string | null = null;
          let variantName: string | null = null;

          let sku = product.sku;
          let price = product.price;
          let imageUrl = product.imageUrl;

          let availableStock = getAvailableStock(
            product.stock,
            product.reservedStock,
          );

          // 6. Resolve selected product variant.

          if (isVariable) {

            if (!line.variantId) {
              throw new CheckoutError(
                `Select an available option for ${product.name}.`,
                400,
                product.id,
              );
            }

            const variant = product.variants.find(
              (item) =>
                item.id === line.variantId &&
                item.productId === product.id,
            );

            if (!variant) {
              throw new CheckoutError(
                `The selected option for ${product.name} is no longer available.`,
                409,
                product.id,
                line.variantId,
              );
            }

            variantId = variant.id;
            variantName = variant.name;

            sku = variant.sku;
            price = variant.price;

            imageUrl =
              variant.imageUrl || product.imageUrl;

            availableStock = getAvailableStock(
              variant.stock,
              variant.reservedStock,
            );

          } else if (line.variantId) {

            // Simple products must not accept a variant ID.

            throw new CheckoutError(
              `${product.name} does not support product variants.`,
              400,
              product.id,
              line.variantId,
            );
          }

          const displayName = variantName
            ? `${product.name} — ${variantName}`
            : product.name;

          // 7. Validate available inventory.

          if (availableStock <= 0) {
            throw new CheckoutError(
              `${displayName} is currently sold out.`,
              409,
              product.id,
              variantId,
            );
          }

          if (line.quantity > availableStock) {
            throw new CheckoutError(
              `Only ${availableStock} unit(s) are available for ${displayName}.`,
              409,
              product.id,
              variantId,
            );
          }

          // 8. Validate authoritative database price.

          if (!validPrice(price)) {
            throw new CheckoutError(
              `${displayName} has an invalid price.`,
              409,
              product.id,
              variantId,
            );
          }

          const lineTotal =
            price * line.quantity;

          if (
            !Number.isSafeInteger(lineTotal) ||
            lineTotal > MAX_DATABASE_INT
          ) {
            throw new CheckoutError(
              `The quantity for ${displayName} exceeds the supported order amount.`,
              400,
              product.id,
              variantId,
            );
          }

          subtotal += lineTotal;

          if (
            !Number.isSafeInteger(subtotal) ||
            subtotal > MAX_DATABASE_INT
          ) {
            throw new CheckoutError(
              "Your checkout exceeds the maximum supported order amount.",
              400,
            );
          }

          // 9. Create authoritative checkout snapshot.

          validatedItems.push({
            productId: product.id,

            variantId,
            variantName,
            sku,

            name: product.name,
            slug: product.slug,
            imageUrl,

            price,
            quantity: line.quantity,
          });
        }

        if (
          validatedItems.length === 0 ||
          subtotal <= 0
        ) {
          throw new CheckoutError(
            "There are no valid products in your cart.",
          );
        }

        // 10. Preserve existing delivery selection flow.
        // Shipping must be calculated before payment.

        const shipping = 0;
        const discount = 0;
        const total = subtotal + shipping - discount;

        const expiresAt = new Date(
          Date.now() +
            CHECKOUT_EXPIRATION_MINUTES * 60 * 1000,
        );

        // Expire previous active checkouts only.
        // Never expire payment-pending checkouts here.

        await tx.checkoutSession.updateMany({
          where: {
            userId,
            status: "ACTIVE",
          },
          data: {
            status: "EXPIRED",
          },
        });

        // 11. Save checkout and variant snapshots.

        return tx.checkoutSession.create({
          data: {
            userId,
            addressId,
            status: "ACTIVE",

            subtotal,
            shipping,
            discount,
            total,

            expiresAt,

            items: {
              create: validatedItems,
            },
          },

          select: {
            id: true,
            status: true,

            subtotal: true,
            shipping: true,
            discount: true,
            total: true,

            shippingMethod: true,
            expiresAt: true,
            createdAt: true,

            address: {
              select: {
                id: true,
                label: true,

                firstName: true,
                lastName: true,
                phone: true,

                country: true,
                address1: true,
                address2: true,
                city: true,
                state: true,
                postalCode: true,
              },
            },

            items: {
              select: {
                id: true,
                productId: true,

                variantId: true,
                variantName: true,
                sku: true,

                name: true,
                slug: true,
                imageUrl: true,

                price: true,
                quantity: true,
              },
            },
          },
        });
      },
      {
        maxWait: 5000,
        timeout: 15000,
        isolationLevel: "Serializable",
      },
    );

    console.info("[CHECKOUT_CREATED]", {
      checkoutId: checkout.id,
      itemCount: checkout.items.length,
      subtotal: checkout.subtotal,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Checkout session created successfully.",
        checkout,
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );

  } catch (error) {

    // Checkout validation errors.

    if (error instanceof CheckoutError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,

          ...(error.productId
            ? { productId: error.productId }
            : {}),

          ...(error.variantId
            ? { variantId: error.variantId }
            : {}),
        },
        { status: error.status },
      );
    }

    // Invalid JSON.

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid checkout request.",
        },
        { status: 400 },
      );
    }

    // Prisma errors.

    const errorCode =
      typeof error === "object" &&
      error !== null &&
      "code" in error
        ? String(error.code)
        : null;

    if (errorCode === "P2034") {
      return NextResponse.json(
        {
          success: false,
          error:
            "Your checkout changed while being prepared. Please try again.",
        },
        { status: 409 },
      );
    }

    if (
      errorCode === "P1001" ||
      errorCode === "P1002" ||
      errorCode === "P1017" ||
      errorCode === "ETIMEDOUT"
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Checkout is temporarily unavailable. Please try again shortly.",
        },
        { status: 503 },
      );
    }

    console.error("[CREATE_CHECKOUT_ERROR]", error);

    return NextResponse.json(
      {
        success: false,
        error:
          "Unable to prepare your checkout. Please try again.",
      },
      { status: 500 },
    );
  }
}