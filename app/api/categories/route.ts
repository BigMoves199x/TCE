import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required.").max(100),
  parentId: z.string().trim().min(1).nullable().optional(),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Invalid colour.").nullable().optional(),
  sortOrder: z.number().int().min(0).max(100000).optional(),
  isActive: z.boolean().default(true),
}).strict();

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

class CategoryError extends Error {
  constructor(message: string, public status: number = 400) {
    super(message);
    this.name = "CategoryError";
  }
}

// GET: Retrieve catalogue categories
export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin.authorized) return admin.response;

    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
    });

    return NextResponse.json(
      { success: true, count: categories.length, categories },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[GET_CATEGORIES_ERROR]", error);
    return NextResponse.json({ success: false, error: "Unable to retrieve categories." }, { status: 500 });
  }
}

// POST: Create a department, category or subcategory
export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin.authorized) return admin.response;

    const parsed = categorySchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json({
        success: false,
        error: "Invalid category information.",
        fields: parsed.error.flatten().fieldErrors,
      }, { status: 400 });
    }

    const data = parsed.data;
    const parentId = data.parentId ?? null;
    const baseSlug = slugify(data.name);

    if (!baseSlug) {
      return NextResponse.json({ success: false, error: "Enter a valid category name." }, { status: 400 });
    }

    const category = await prisma.$transaction(async (tx) => {
      let slug = baseSlug;

      if (parentId) {
        const parent = await tx.category.findUnique({
          where: { id: parentId },
          include: {
            parent: {
              select: { id: true, parentId: true },
            },
          },
        });

        if (!parent) throw new CategoryError("Parent category not found.", 404);

        // Maximum hierarchy: department → category → subcategory.
        if (parent.parent?.parentId) {
          throw new CategoryError("A subcategory cannot contain another category.");
        }

        slug = `${parent.slug}-${baseSlug}`;
      }

      if (slug.length > 250) {
        throw new CategoryError("The generated category slug is too long.");
      }

      const existingCategory = await tx.category.findUnique({ where: { slug } });

      if (existingCategory) {
        throw new CategoryError("A category with this name already exists in this section.", 409);
      }

      const ordering = await tx.category.aggregate({
        where: { parentId },
        _max: { sortOrder: true },
      });

      return tx.category.create({
        data: {
          name: data.name,
          slug,
          parentId,
          accent: data.accent,
          sortOrder: data.sortOrder ?? ((ordering._max.sortOrder ?? -1) + 1),
          isActive: data.isActive,
        },
        include: {
          _count: {
            select: { products: true, children: true },
          },
        },
      });
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({
      success: true,
      message: "Category created successfully.",
      category,
    }, { status: 201 });

  } catch (error) {
    if (error instanceof CategoryError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }

    if (error instanceof SyntaxError) {
      return NextResponse.json({ success: false, error: "Invalid JSON request." }, { status: 400 });
    }

    const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : null;

    if (code === "P2002") {
      return NextResponse.json({ success: false, error: "Category slug already exists." }, { status: 409 });
    }

    if (code === "P2034") {
      return NextResponse.json({ success: false, error: "The catalogue changed. Please try again." }, { status: 409 });
    }

    console.error("[CREATE_CATEGORY_ERROR]", error);

    return NextResponse.json({ success: false, error: "Unable to create category." }, { status: 500 });
  }
}