import { NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_QUANTITY_PER_PRODUCT = 20;
const MAX_CART_ITEMS = 100;
const MAX_DATABASE_INT = 2_147_483_647;
const CHECKOUT_EXPIRATION_MINUTES = 30;

const checkoutSchema = z.object({
  addressId: z
    .string()
    .trim()
    .min(1, "A delivery address is required.")
    .max(191),

  items: z
    .array(
      z.object({
        productId: z
          .string()
          .trim()
          .min(1, "Product ID is required.")
          .max(191),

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

type ValidatedCheckoutItem = {
  productId: string;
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
  ) {
    super(message);
    this.name = "CheckoutError";
  }
}

export async function POST(request: Request) {
  try {
    /*
     * 1. Authenticate customer
     */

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

    /*
     * 2. Validate request body
     */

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

    /*
     * 3. Merge duplicate product IDs
     */

    const quantityByProduct = new Map<string, number>();

    for (const item of items) {
      const currentQuantity =
        quantityByProduct.get(item.productId) ?? 0;

      const combinedQuantity =
        currentQuantity + item.quantity;

      if (combinedQuantity > MAX_QUANTITY_PER_PRODUCT) {
        throw new CheckoutError(
          `You can purchase a maximum of ${MAX_QUANTITY_PER_PRODUCT} units of each product per checkout.`,
          400,
          item.productId,
        );
      }

      quantityByProduct.set(
        item.productId,
        combinedQuantity,
      );
    }

    const productIds = Array.from(
      quantityByProduct.keys(),
    );

    /*
     * 4. Validate and create checkout atomically
     */

    const checkout = await prisma.$transaction(
      async (tx) => {
        /*
         * Verify delivery address ownership
         */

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
          );
        }

        /*
         * Retrieve trusted product information
         */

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
            imageUrl: true,
            price: true,
            stock: true,
            reservedStock: true,
          },
        });

        if (products.length !== productIds.length) {
          throw new CheckoutError(
            "One or more products in your cart are no longer available.",
            409,
          );
        }

        /*
         * Validate inventory and calculate prices
         * All monetary values remain in kobo.
         */

        const validatedItems: ValidatedCheckoutItem[] = [];

        let subtotal = 0;

        for (const product of products) {
          const quantity =
            quantityByProduct.get(product.id) ?? 0;

          if (quantity < 1) {
            throw new CheckoutError(
              "Invalid product quantity.",
              400,
              product.id,
            );
          }

          const availableStock = Math.max(0, product.stock - product.reservedStock);

          if (availableStock <= 0) {
            throw new CheckoutError(
              `${product.name} is currently sold out.`,
              409,
              product.id,
            );
          }

          if (quantity > availableStock) {
            throw new CheckoutError(
              `Only ${availableStock} ${
                availableStock === 1
                  ? "unit is"
                  : "units are"
              } available for ${product.name}.`,
              409,
              product.id,
            );
          }

          if (
            !Number.isSafeInteger(product.price) ||
            product.price <= 0 ||
            product.price > MAX_DATABASE_INT
          ) {
            throw new CheckoutError(
              `${product.name} has an invalid price. Please contact support.`,
              409,
              product.id,
            );
          }

          const lineTotal = product.price * quantity;

          if (
            !Number.isSafeInteger(lineTotal) ||
            lineTotal > MAX_DATABASE_INT
          ) {
            throw new CheckoutError(
              `The order quantity for ${product.name} exceeds the supported amount.`,
              400,
              product.id,
            );
          }

          subtotal += lineTotal;

          if (
            !Number.isSafeInteger(subtotal) ||
            subtotal > MAX_DATABASE_INT
          ) {
            throw new CheckoutError(
              "Your checkout exceeds the maximum supported order amount.",
            );
          }

          validatedItems.push({
            productId: product.id,
            name: product.name,
            slug: product.slug,
            imageUrl: product.imageUrl,
            price: product.price,
            quantity,
          });
        }

        if (validatedItems.length === 0 || subtotal <= 0) {
          throw new CheckoutError(
            "There are no valid products in your cart.",
          );
        }

        /*
         * Temporary delivery and discount values.
         * Delivery must be calculated before payment.
         */

        const shipping = 0;
        const discount = 0;
        const total = subtotal + shipping - discount;

        const expiresAt = new Date(
          Date.now() +
            CHECKOUT_EXPIRATION_MINUTES * 60 * 1000,
        );

        /*
         * Expire previous active checkout sessions
         */

        await tx.checkoutSession.updateMany({
          where: {
            userId,
            status: "ACTIVE",
          },
          data: {
            status: "EXPIRED",
          },
        });

        /*
         * Create checkout and product snapshots
         */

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
              create: validatedItems.map((item) => ({
                productId: item.productId,
                name: item.name,
                slug: item.slug,
                imageUrl: item.imageUrl,
                price: item.price,
                quantity: item.quantity,
              })),
            },
          },

          select: {
            id: true,
            status: true,
            subtotal: true,
            shipping: true,
            discount: true,
            total: true,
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

    /*
     * 5. Return successful checkout
     */

    console.info("[CHECKOUT_CREATED]", {
      checkoutId: checkout.id,
      itemCount: checkout.items.length,
      subtotal: checkout.subtotal,
      total: checkout.total,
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
    /*
     * Handle checkout validation errors
     */

    if (error instanceof CheckoutError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
          ...(error.productId
            ? { productId: error.productId }
            : {}),
        },
        { status: error.status },
      );
    }

    /*
     * Handle invalid JSON
     */

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        {
          success: false,
          error: "The checkout request contains invalid JSON.",
        },
        { status: 400 },
      );
    }

    /*
     * Handle Prisma errors
     */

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
      errorCode === "P1017"
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Our checkout service is temporarily unavailable. Please try again shortly.",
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