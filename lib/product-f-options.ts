import "server-only";
import { prisma } from "@/lib/prisma";

// Only call after authorizing the administrator on the server.
export async function loadProductFormOptions() {
  const [categories, brands, suppliers] = await Promise.all([
    prisma.category.findMany({ select: { id: true, name: true, slug: true, parentId: true, isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    prisma.brand.findMany({ select: { id: true, name: true, isActive: true }, orderBy: { name: "asc" } }),
    prisma.supplier.findMany({ select: { id: true, name: true, isActive: true }, orderBy: { name: "asc" } }),
  ]);
  return { categories, brands, suppliers };
}
