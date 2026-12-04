
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { SHOP_CATEGORIES } from "@/lib/shop-categories";
import { requireAdmin } from "@/lib/require-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_DATABASE_INT = 2_147_483_647;

const productSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Product name is required")
      .max(150, "Product name is too long"),

    slug: z
      .string()
      .trim()
      .min(2, "Slug is required")
      .max(180, "Slug is too long")
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug must contain lowercase letters, numbers and hyphens only",
      ),

    description: z
      .string()
      .trim()
      .min(10, "Description is too short")
      .max(10000, "Description is too long"),

    // Price is stored in kobo.
    price: z
      .number()
      .int("Price must be a whole number in kobo")
      .positive("Price must be greater than zero")
      .max(MAX_DATABASE_INT, "Price exceeds the supported limit"),

    category: z
      .string()
      .trim()
      .refine(
        (value) =>
          SHOP_CATEGORIES.some(
            (category) => category.value === value,
          ),
        "Select a valid product category",
      ),

    imageUrl: z
      .string()
      .url("The main product image is invalid"),

    images: z
      .array(
        z.string().url("One of the uploaded image URLs is invalid"),
      )
      .min(1, "Upload at least one product image")
      .max(5, "You can upload no more than five product images"),

    stock: z
      .number()
      .int("Stock must be a whole number")
      .min(0, "Stock cannot be negative")
      .max(MAX_DATABASE_INT, "Stock exceeds the supported limit"),

    featured: z.boolean().default(false),

    status: z
      .enum(["DRAFT", "PUBLISHED", "ARCHIVED"])
      .default("DRAFT"),
  })
  .superRefine((data, context) => {
    if (data.images[0] !== data.imageUrl) {
      context.addIssue({
        code: "custom",
        path: ["images"],
        message: "The first image must be the main product image.",
      });
    }

    if (new Set(data.images).size !== data.images.length) {
      context.addIssue({
        code: "custom",
        path: ["images"],
        message: "Duplicate product images are not allowed.",
      });
    }
  });

// ========================================
// GET PUBLIC PRODUCTS
// ========================================

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      where: {
        status: "PUBLISHED",
      },
      orderBy: [
        { featured: "desc" },
        { createdAt: "desc" },
      ],
    });

    return NextResponse.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("[GET_PRODUCTS_ERROR]", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to retrieve products.",
      },
      { status: 500 },
    );
  }
}

// ========================================
// CREATE PRODUCT — ADMIN ONLY
// ========================================

export async function POST(request: Request) {
  try {
    // Verify the authenticated user's database role.
    const authorization = await requireAdmin();

    if (!authorization.authorized) {
      return authorization.response;
    }

    // Read the submitted product information.
    const body: unknown = await request.json();

    // Validate the submitted product.
    const result = productSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid product information.",
          fields: result.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    // Save the validated product to the database.
    const product = await prisma.product.create({
      data: result.data,
    });

    console.log("[PRODUCT_CREATED]", {
      productId: product.id,
      name: product.name,
      category: product.category,
      status: product.status,
      administratorId: authorization.user.id,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Product created successfully.",
        product,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[CREATE_PRODUCT_ERROR]", error);

    // Invalid JSON request.
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        {
          success: false,
          error: "The request body is not valid JSON.",
        },
        { status: 400 },
      );
    }

    // Prisma database errors.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error
    ) {
      // Duplicate product slug.
      if (error.code === "P2002") {
        return NextResponse.json(
          {
            success: false,
            error: "A product with this slug already exists.",
            fields: {
              slug: ["This product slug is already in use."],
            },
          },
          { status: 409 },
        );
      }

      // Database connectivity errors.
      if (
        error.code === "P1001" ||
        error.code === "P1002" ||
        error.code === "P1017"
      ) {
        return NextResponse.json(
          {
            success: false,
            error:
              "The database is temporarily unavailable. Please try again.",
          },
          { status: 503 },
        );
      }
    }

    return NextResponse.json(
      {
        success: false,
        error: "Unable to create product.",
      },
      { status: 500 },
    );
  }
}
