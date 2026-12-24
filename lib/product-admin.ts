import "server-only";
import { z } from "zod";
import { NextResponse } from "next/server";
import { publicIdFromImageUrl, type ProductImageMetadata } from "@/lib/product-images";
import type { Prisma } from "@/app/generated/prisma/client";

const MAX = 2_147_483_647;
const text = (max: number) => z.string().trim().min(1).max(max).nullable().optional();
const money = z.number().int().min(0).max(MAX);
const imageUrl = z.string().url().max(2048).refine(url => /^https?:\/\//i.test(url), "Use an HTTP or HTTPS image URL.");
const legacyCategories: Record<string, string> = {
  ARTWORKS: "artworks", ART_SUPPLIES: "art-supplies", CUSTOM_PIECES: "artworks-custom-pieces",
  MERCHANDISE: "merchandise-creative-play-merchandise", CREATIVE_PLAY: "merchandise-creative-play-creative-play", SIP_AND_PAINT: "creative-kits-sip-paint",
};
const fields = z.object({
  name: z.string().trim().min(2).max(150),
  slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(10).max(10000),
  shortDescription: text(500),
  price: money.positive(),
  costPrice: money.nullable().optional(),
  compareAtPrice: money.positive().nullable().optional(),
  category: z.string().trim().min(2).max(100).optional(),
  categoryId: z.string().trim().min(1).max(100).optional(),
  brandId: text(100),
  supplierId: text(100),
  sku: text(100),
  barcode: text(100),
  weightInGrams: z.number().int().positive().max(MAX).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  metaTitle: text(160),
  metaDescription: text(500),
  imageUrl,
  images: z.array(imageUrl).min(1).max(5),
  imageMetadata: z.array(z.object({
    url: imageUrl, publicId: z.string().min(1).max(255),
    width: z.number().int().positive().max(MAX), height: z.number().int().positive().max(MAX),
  }).strict()).max(5).optional(),
  stock: z.number().int().min(0).max(MAX),
  featured: z.boolean().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
}).strict();

export const createProductSchema = fields;
export const updateProductSchema = fields.partial().extend({
  expectedStock: z.number().int().min(0).max(MAX).optional(),
}).strict().refine(data => Object.keys(data).some(key => key !== "expectedStock"), "Provide at least one field to update.");

export const publicProductSelect = {
  id: true, name: true, slug: true, description: true, shortDescription: true,
  price: true, compareAtPrice: true, category: true, categoryId: true, brandId: true,
  imageUrl: true, images: true, stock: true, reservedStock: true, featured: true,
  status: true, productType: true, inventoryMode: true, createdAt: true, updatedAt: true,
} as const;

export const adminProductSelect = {
  ...publicProductSelect, costPrice: true, supplierId: true, sku: true, barcode: true,
  weightInGrams: true, tags: true, metaTitle: true, metaDescription: true,
} as const;

export class ProductError extends Error {
  constructor(message: string, public status = 400) { super(message); this.name = "ProductError"; }
}

export function invalidProduct(error: z.ZodError) {
  return NextResponse.json({ success: false, error: "Invalid product information.", fields: error.flatten().fieldErrors, formErrors: error.flatten().formErrors }, { status: 400 });
}

export function productError(error: unknown, fallback: string) {
  if (error instanceof ProductError) return NextResponse.json({ success: false, error: error.message }, { status: error.status });
  if (error instanceof SyntaxError) return NextResponse.json({ success: false, error: "Invalid JSON request." }, { status: 400 });
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  if (code === "P2002") return NextResponse.json({ success: false, error: "This product slug or SKU is already in use." }, { status: 409 });
  if (code === "P2025") return NextResponse.json({ success: false, error: "Product not found." }, { status: 404 });
  if (code === "P2034" || code === "P2003") return NextResponse.json({ success: false, error: "The product or inventory changed. Refresh and try again." }, { status: 409 });
  if (["P1001", "P1002", "P1017", "ETIMEDOUT"].includes(code)) return NextResponse.json({ success: false, error: "Database temporarily unavailable." }, { status: 503 });
  console.error("[PRODUCT_ERROR]", error);
  return NextResponse.json({ success: false, error: fallback }, { status: 500 });
}

export function validateImages(images: string[], primary: string) {
  if (!images.length || images[0] !== primary || new Set(images).size !== images.length) {
    throw new ProductError("Upload unique images and make the first image the main product image.");
  }
}

export function validatePricing(price: number, compareAtPrice: number | null | undefined) {
  if (compareAtPrice != null && compareAtPrice < price) throw new ProductError("Compare-at price cannot be lower than the selling price.");
}

export async function resolveCategory(tx: Prisma.TransactionClient, categoryId?: string, legacy?: string) {
  const slug = legacy && Object.prototype.hasOwnProperty.call(legacyCategories, legacy) ? legacyCategories[legacy] : undefined;
  if (!categoryId && !slug) throw new ProductError("Select a valid catalogue category.");
  const selected = await tx.category.findUnique({
    where: categoryId ? { id: categoryId } : { slug: slug! },
    include: { parent: { include: { parent: true } } },
  });
  if (!selected) throw new ProductError("Selected category was not found.");
  const path = [selected.parent?.parent, selected.parent, selected].filter((node): node is NonNullable<typeof node> => Boolean(node));
  if (path[0]?.parentId || path.some(node => !node.isActive)) throw new ProductError("Choose a category in an active catalogue department.");
  const slugs = path.map(node => node.slug);
  const root = slugs[0];
  if (!root) throw new ProductError("Invalid category hierarchy.");
  let category: string;
  if (slugs.includes("creative-kits-sip-paint")) category = "SIP_AND_PAINT";
  else if (slugs.includes("artworks-custom-pieces")) category = "CUSTOM_PIECES";
  else if (slugs.includes("merchandise-creative-play-creative-play")) category = "CREATIVE_PLAY";
  else if (root === "merchandise-creative-play") category = "MERCHANDISE";
  else category = root.toUpperCase().replace(/-/g, "_");
  return { categoryId: selected.id, category };
}

export async function validateRelations(tx: Prisma.TransactionClient, brandId?: string | null, supplierId?: string | null) {
  if (brandId && !await tx.brand.findFirst({ where: { id: brandId, isActive: true }, select: { id: true } })) throw new ProductError("Choose an active brand.");
  if (supplierId && !await tx.supplier.findFirst({ where: { id: supplierId, isActive: true }, select: { id: true } })) throw new ProductError("Choose an active supplier.");
}

// Keep the legacy gallery and structured gallery in sync; retain metadata for unchanged images.
export async function syncProductImages(tx: Prisma.TransactionClient, productId: string, images: string[], name: string, metadata: ProductImageMetadata[] = []) {
  const byUrl = new Map<string, ProductImageMetadata>();
  for (const item of metadata) {
    if (!images.includes(item.url) || byUrl.has(item.url) || publicIdFromImageUrl(item.url) !== item.publicId) {
      throw new ProductError("Invalid image metadata.");
    }
    byUrl.set(item.url, item);
  }
  const existing = await tx.productImage.findMany({ where: { productId, variantId: null }, orderBy: { createdAt: "asc" } });
  const keep: string[] = [];
  for (const [index, url] of images.entries()) {
    const previous = existing.find(image => image.url === url);
    const info = byUrl.get(url);
    const publicId = publicIdFromImageUrl(url);
    const data = { sortOrder: index, isPrimary: index === 0,
      ...(publicId && { publicId }),
      ...(info && { width: info.width, height: info.height }),
    };
    const image = previous
      ? await tx.productImage.update({ where: { id: previous.id }, data })
      : await tx.productImage.create({ data: { productId, url, alt: name, ...data } });
    keep.push(image.id);
  }
  await tx.productImage.deleteMany({ where: { productId, variantId: null, id: { notIn: keep } } });
}

export async function logStock(tx: Prisma.TransactionClient, productId: string, before: number, after: number, reserved: number, administratorId: string) {
  if (before === after) return;
  await tx.inventoryMovement.create({ data: {
    productId, type: "ADJUSTMENT", quantity: after - before, stockBefore: before, stockAfter: after,
    reservedBefore: reserved, reservedAfter: reserved, reason: "Admin product form", createdById: administratorId,
  } });
}
