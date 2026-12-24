import ProductForm from "@/app/components/ui/admin/ProductForm";
import { requireAdminPage } from "@/lib/require-admin";
import { loadProductFormOptions } from "@/lib/product-f-options";

export const dynamic = "force-dynamic";
export default async function NewProductPage() {
  await requireAdminPage();
  const options = await loadProductFormOptions();
  return <ProductForm options={options} />;
}
