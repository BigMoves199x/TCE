import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { updateBrandSchema, brandSelect, BrandError, handleBrandError } from "@/lib/brand-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// GET: Retrieve an individual brand
export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const admin = await requireAdmin();
    if (!admin.authorized) return admin.response;

    const { id } = await params;

    const brand = await prisma.brand.findUnique({
      where: { id },
      select: brandSelect,
    });

    if (!brand) throw new BrandError("Brand not found.", 404);

    return NextResponse.json({ success: true, brand }, {
      headers: { "Cache-Control": "no-store" },
    });

  } catch (error) {
    return handleBrandError(error, "Unable to retrieve brand.");
  }
}

// PATCH: Update or deactivate a brand
export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const admin = await requireAdmin();
    if (!admin.authorized) return admin.response;

    const { id } = await params;
    const parsed = updateBrandSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json({
        success: false,
        error: "Invalid brand information.",
        fields: parsed.error.flatten().fieldErrors,
      }, { status: 400 });
    }

    const data = parsed.data;

    const brand = await prisma.$transaction(async tx => {
      const existing = await tx.brand.findUnique({ where: { id } });

      if (!existing) throw new BrandError("Brand not found.", 404);

      if (data.name) {
        const duplicate = await tx.brand.findFirst({
          where: {
            id: { not: id },
            name: { equals: data.name, mode: "insensitive" },
          },
        });

        if (duplicate) throw new BrandError("A brand with this name already exists.", 409);
      }

      return tx.brand.update({
        where: { id },
        data,
        select: brandSelect,
      });

    }, { isolationLevel: "Serializable" });

    return NextResponse.json({
      success: true,
      message: "Brand updated successfully.",
      brand,
    });

  } catch (error) {
    return handleBrandError(error, "Unable to update brand.");
  }
}