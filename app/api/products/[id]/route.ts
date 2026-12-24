import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminUser, requireAdmin } from "@/lib/require-admin";
import { updateProductSchema, publicProductSelect, adminProductSelect, invalidProduct, productError, ProductError, resolveCategory, validateRelations, validateImages, validatePricing, syncProductImages, logStock } from "@/lib/product-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const admin = await getAdminUser();
    const privateView = Boolean(admin) && new URL(request.url).searchParams.get("admin") === "1";
    const product = await prisma.product.findFirst({
      where: { id, ...(admin ? {} : { status: "PUBLISHED" as const }) },
      select: privateView ? adminProductSelect : publicProductSelect,
    });
    if (!product) throw new ProductError("Product not found.", 404);
    return NextResponse.json({ success: true, product }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return productError(error, "Unable to retrieve the product."); }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const admin = await requireAdmin();
    if (!admin.authorized) return admin.response;
    const { id } = await params;
    const parsed = updateProductSchema.safeParse(await request.json());
    if (!parsed.success) return invalidProduct(parsed.error);
    const { categoryId, category, expectedStock, stock, imageMetadata, ...data } = parsed.data;

    const updated = await prisma.$transaction(async tx => {
      const existing = await tx.product.findUnique({ where: { id } });
      if (!existing) throw new ProductError("Product not found.", 404);
      if (existing.productType !== "SIMPLE" || existing.inventoryMode !== "PRODUCT") throw new ProductError("Variable product editing is not enabled yet.", 409);
      let organization: { categoryId: string; category: string } | undefined;
      if (categoryId && categoryId !== existing.categoryId) organization = await resolveCategory(tx, categoryId);
      else if (!categoryId && category && (category !== existing.category || !existing.categoryId)) organization = await resolveCategory(tx, undefined, category);
      await validateRelations(tx, data.brandId !== existing.brandId ? data.brandId : undefined, data.supplierId !== existing.supplierId ? data.supplierId : undefined);
      if (data.images !== undefined || data.imageUrl !== undefined) validateImages(data.images ?? existing.images, data.imageUrl ?? existing.imageUrl);
      if (data.price !== undefined || data.compareAtPrice !== undefined) validatePricing(data.price ?? existing.price, data.compareAtPrice === undefined ? existing.compareAtPrice : data.compareAtPrice);

      const nextStock = stock ?? existing.stock;
      if (stock !== undefined && stock !== existing.stock) {
        if (expectedStock !== existing.stock) throw new ProductError("Stock has changed. Reload the product before adjusting stock.", 409);
        if (nextStock < existing.reservedStock) throw new ProductError("Stock cannot be lower than reserved inventory.", 409);
      }

      const saved = await tx.product.update({
        where: { id },
        data: { ...data, ...organization, ...(stock !== undefined && stock !== existing.stock ? { stock } : {}) },
        select: adminProductSelect,
      });
      if (data.images !== undefined || data.imageUrl !== undefined || imageMetadata !== undefined) await syncProductImages(tx, id, saved.images, saved.name, imageMetadata);
      await logStock(tx, id, existing.stock, saved.stock, existing.reservedStock, admin.user.id);
      return saved;
    }, { isolationLevel: "Serializable", timeout: 15000 });

    return NextResponse.json({ success: true, message: "Product updated successfully.", product: updated });
  } catch (error) { return productError(error, "Unable to update the product."); }
}

// Archive instead of deleting: orders, checkouts and inventory history retain their product references.
export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const admin = await requireAdmin();
    if (!admin.authorized) return admin.response;
    const { id } = await params;
    const product = await prisma.product.update({
      where: { id }, data: { status: "ARCHIVED", featured: false }, select: adminProductSelect,
    });
    return NextResponse.json({ success: true, message: "Product archived successfully.", archived: true, product });
  } catch (error) { return productError(error, "Unable to archive the product."); }
}
