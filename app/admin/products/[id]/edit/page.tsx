import { notFound } from "next/navigation";
import ProductForm from "@/app/components/ui/admin/ProductForm";
import { requireAdminPage } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { adminProductSelect } from "@/lib/product-admin";
import { loadProductFormOptions } from "@/lib/product-f-options";

export const dynamic = "force-dynamic";
export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const [product, options] = await Promise.all([
    prisma.product.findUnique({ where: { id }, select: adminProductSelect }),
    loadProductFormOptions(),
  ]);
  if (!product) notFound();
  return <ProductForm product={product} options={options} />;
}
