import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(3000).nullable().optional(),
  imageUrl: z.string().url().refine(url => /^https?:\/\//i.test(url)).nullable().optional(),
  icon: z.string().trim().max(100).nullable().optional(),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
  sortOrder: z.number().int().min(0).max(100000).optional(),
  isActive: z.boolean().optional(),
  featured: z.boolean().optional(),
  metaTitle: z.string().trim().max(160).nullable().optional(),
  metaDescription: z.string().trim().max(500).nullable().optional(),
}).strict().refine(data => Object.keys(data).length > 0, {
  message: "Provide at least one field to update.",
});

const categoryInclude = {
  parent: true,
  children: { orderBy: { sortOrder: "asc" as const } },
  _count: { select: { products: true, children: true } },
};

class CategoryError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
    this.name = "CategoryError";
  }
}

function handleError(error: unknown, fallback: string) {
  if (error instanceof CategoryError) {
    return NextResponse.json({ success: false, error: error.message }, { status: error.status });
  }

  if (error instanceof SyntaxError) {
    return NextResponse.json({ success: false, error: "Invalid JSON request." }, { status: 400 });
  }

  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : null;

  if (code === "P2025") {
    return NextResponse.json({ success: false, error: "Category not found." }, { status: 404 });
  }

  if (code === "P2003") {
    return NextResponse.json({ success: false, error: "This category is still connected to other records." }, { status: 409 });
  }

  if (code === "P2034" || code === "P2002") {
    return NextResponse.json({ success: false, error: "The catalogue changed. Please try again." }, { status: 409 });
  }

  console.error("[CATEGORY_ERROR]", error);

  return NextResponse.json({ success: false, error: fallback }, { status: 500 });
}

// GET CATEGORY
export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const admin = await requireAdmin();
    if (!admin.authorized) return admin.response;

    const { id } = await params;

    const category = await prisma.category.findUnique({
      where: { id },
      include: categoryInclude,
    });

    if (!category) throw new CategoryError("Category not found.", 404);

    return NextResponse.json({ success: true, category }, {
      headers: { "Cache-Control": "no-store" },
    });

  } catch (error) {
    return handleError(error, "Unable to retrieve category.");
  }
}

// UPDATE CATEGORY
export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const admin = await requireAdmin();
    if (!admin.authorized) return admin.response;

    const { id } = await params;
    const parsed = categorySchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json({
        success: false,
        error: "Invalid category information.",
        fields: parsed.error.flatten().fieldErrors,
      }, { status: 400 });
    }

    const category = await prisma.$transaction(async tx => {
      const existing = await tx.category.findUnique({ where: { id } });

      if (!existing) throw new CategoryError("Category not found.", 404);

      if (parsed.data.name) {
        const duplicate = await tx.category.findFirst({
          where: {
            id: { not: id },
            parentId: existing.parentId,
            name: { equals: parsed.data.name, mode: "insensitive" },
          },
        });

        if (duplicate) throw new CategoryError("A category with this name already exists in this section.", 409);
      }

      return tx.category.update({
        where: { id },
        data: parsed.data,
        include: categoryInclude,
      });
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({
      success: true,
      message: "Category updated successfully.",
      category,
    });

  } catch (error) {
    return handleError(error, "Unable to update category.");
  }
}

// DELETE CATEGORY
export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const admin = await requireAdmin();
    if (!admin.authorized) return admin.response;

    const { id } = await params;

    await prisma.$transaction(async tx => {
      const category = await tx.category.findUnique({
        where: { id },
        include: {
          _count: { select: { products: true, children: true } },
        },
      });

      if (!category) throw new CategoryError("Category not found.", 404);

      if (category._count.products > 0) {
        throw new CategoryError("Move the assigned products before deleting this category.", 409);
      }

      if (category._count.children > 0) {
        throw new CategoryError("This category contains subcategories and cannot be deleted.", 409);
      }

      await tx.category.delete({ where: { id } });
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({
      success: true,
      message: "Category deleted successfully.",
    });

  } catch (error) {
    return handleError(error, "Unable to delete category.");
  }
}