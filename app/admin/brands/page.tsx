import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { brandSelect } from "@/lib/brand-admin";
import BrandManager from "@/app/components/ui/admin/BrandManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Brands | TCE Administration",
  description: "Manage product brands and manufacturers.",
};

export default async function BrandsPage() {
  const admin = await requireAdmin();

  if (!admin.authorized) {
    redirect(admin.response.status === 401 ? "/sign-in?callbackUrl=%2Fadmin%2Fbrands" : "/");
  }

  const brands = await prisma.brand.findMany({
    orderBy: [{ featured: "desc" }, { name: "asc" }],
    select: brandSelect,
  });

  return <BrandManager initialBrands={brands} />;
}