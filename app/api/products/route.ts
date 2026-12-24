import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { createProductSchema, publicProductSelect, adminProductSelect, invalidProduct, productError, resolveCategory, validateRelations, validateImages, validatePricing, syncProductImages, logStock } from "@/lib/product-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      select: publicProductSelect,
    });
    return NextResponse.json({ success: true, count: products.length, products });
  } catch (error) { return productError(error, "Unable to retrieve products."); }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin.authorized) return admin.response;
    const parsed = createProductSchema.safeParse(await request.json());
    if (!parsed.success) return invalidProduct(parsed.error);
    const { categoryId, category, imageMetadata, ...data } = parsed.data;
    validateImages(data.images, data.imageUrl);
    validatePricing(data.price, data.compareAtPrice);
    const product = await prisma.$transaction(async tx => {
      const organization = await resolveCategory(tx, categoryId, category);
      await validateRelations(tx, data.brandId, data.supplierId);
      const created = await tx.product.create({
        data: { ...data, ...organization, productType: "SIMPLE", inventoryMode: "PRODUCT" },
        select: adminProductSelect,
      });
      await syncProductImages(tx, created.id, created.images, created.name, imageMetadata);
      await logStock(tx, created.id, 0, created.stock, 0, admin.user.id);
      return created;
    }, { isolationLevel: "Serializable", timeout: 15000 });
    return NextResponse.json({ success: true, message: "Product created successfully.", product }, { status: 201 });
  } catch (error) { return productError(error, "Unable to create product."); }
}
