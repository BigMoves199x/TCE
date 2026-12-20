import { NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { calculateShipping } from "@/lib/shipping";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_DATABASE_INT = 2_147_483_647;

const shippingSchema = z.object({
  method: z.enum(["STANDARD", "EXPRESS"]),
}).strict();

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

class ShippingError extends Error {
  constructor(
    message: string,
    public status: number = 400,
  ) {
    super(message);
    this.name = "ShippingError";
  }
}

export async function PATCH(
  request: Request,
  { params }: RouteContext,
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          error: "You must be signed in.",
        },
        { status: 401 },
      );
    }

    const userId = session.user.id;
    const { id } = await params;

    const body: unknown = await request.json();
    const parsed = shippingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid delivery method.",
        },
        { status: 400 },
      );
    }

    const { method } = parsed.data;

    const result = await prisma.$transaction(
      async (tx) => {
        const checkout =
          await tx.checkoutSession.findFirst({
            where: {
              id,
              userId,
            },
            include: {
              address: true,
            },
          });

        if (!checkout) {
          throw new ShippingError(
            "Checkout session not found.",
            404,
          );
        }

        if (
          checkout.status !== "ACTIVE" ||
          checkout.expiresAt.getTime() <= Date.now()
        ) {
          throw new ShippingError(
            "Your checkout has expired. Please return to your cart.",
            409,
          );
        }

        if (checkout.address.userId !== userId) {
          throw new ShippingError(
            "Invalid delivery address.",
            403,
          );
        }

        /*
         * Calculate shipping using the saved address.
         * Never accept a shipping fee from the browser.
         */

        const shipping = calculateShipping(
          {
            country: checkout.address.country,
            state: checkout.address.state,
            city: checkout.address.city,
          },
          method,
        );

        if (!shipping) {
          throw new ShippingError(
            "This delivery method is unavailable for your address. Please review your delivery information.",
            400,
          );
        }

        const total =
          checkout.subtotal +
          shipping.fee -
          checkout.discount;

        if (
          !Number.isSafeInteger(total) ||
          total <= 0 ||
          total > MAX_DATABASE_INT
        ) {
          throw new ShippingError(
            "Unable to calculate your order total.",
            400,
          );
        }

        /*
         * Update only an active, unexpired checkout
         * belonging to this customer.
         */

        const updated =
          await tx.checkoutSession.updateMany({
            where: {
              id,
              userId,
              status: "ACTIVE",
              expiresAt: {
                gt: new Date(),
              },
            },
            data: {
              shippingMethod: shipping.method,
              shipping: shipping.fee,
              total,
            },
          });

        if (updated.count !== 1) {
          throw new ShippingError(
            "Your checkout is no longer active.",
            409,
          );
        }

        const updatedCheckout =
          await tx.checkoutSession.findUniqueOrThrow({
            where: {
              id,
            },
            select: {
              id: true,
              subtotal: true,
              shipping: true,
              discount: true,
              total: true,
              shippingMethod: true,
              expiresAt: true,
              status: true,
            },
          });

        return {
          checkout: updatedCheckout,
          zone: shipping.zone,
          zoneLabel: shipping.zoneLabel,
        };
      },
      {
        isolationLevel: "Serializable",
        maxWait: 5000,
        timeout: 15000,
      },
    );

    return NextResponse.json(
      {
        success: true,
        message: "Delivery method updated successfully.",
        ...result,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    if (error instanceof ShippingError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: error.status },
      );
    }

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid shipping request.",
        },
        { status: 400 },
      );
    }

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
            "Your checkout changed. Please try again.",
        },
        { status: 409 },
      );
    }

    console.error("[CHECKOUT_SHIPPING_ERROR]", error);

    return NextResponse.json(
      {
        success: false,
        error:
          "Unable to update delivery. Please try again.",
      },
      { status: 500 },
    );
  }
}