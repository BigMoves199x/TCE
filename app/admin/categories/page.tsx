import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import CategoryManager from "@/app/components/ui/admin/CategoryManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Categories | TCE Administration",
};

export default async function CategoriesPage() {
  const admin = await requireAdmin();

  if (!admin.authorized) {
    redirect(admin.response.status === 401 ? "/sign-in?callbackUrl=%2Fadmin%2Fcategories" : "/");
  }

  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      parentId: true,
      description: true,
      accent: true,
      sortOrder: true,
      isActive: true,
      featured: true,
      _count: { select: { products: true, children: true } },
    },
  });

  return <CategoryManager initialCategories={categories} />;
}