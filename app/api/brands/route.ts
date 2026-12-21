import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { brandSchema, brandSelect, slugifyBrand, BrandError, handleBrandError } from "@/lib/brand-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET: Retrieve all brands
export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin.authorized) return admin.response;

    const brands = await prisma.brand.findMany({
      orderBy: [{ featured: "desc" }, { name: "asc" }],
      select: brandSelect,
    });

    return NextResponse.json({
      success: true,
      count: brands.length,
      brands,
    }, { headers: { "Cache-Control": "no-store" } });

  } catch (error) {
    return handleBrandError(error, "Unable to retrieve brands.");
  }
}

// POST: Create a brand
export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin.authorized) return admin.response;

    const parsed = brandSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json({
        success: false,
        error: "Invalid brand information.",
        fields: parsed.error.flatten().fieldErrors,
      }, { status: 400 });
    }

    const data = parsed.data;
    const slug = slugifyBrand(data.name);

    if (!slug) throw new BrandError("Enter a valid brand name.");

    const brand = await prisma.$transaction(async tx => {
      const existing = await tx.brand.findFirst({
        where: {
          OR: [
            { slug },
            { name: { equals: data.name, mode: "insensitive" } },
          ],
        },
      });

      if (existing) throw new BrandError("This brand already exists.", 409);

      return tx.brand.create({
        data: { ...data, slug },
        select: brandSelect,
      });

    }, { isolationLevel: "Serializable" });

    return NextResponse.json({
      success: true,
      message: "Brand created successfully.",
      brand,
    }, { status: 201 });

  } catch (error) {
    return handleBrandError(error, "Unable to create brand.");
  }
}