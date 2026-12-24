import { requireAdminPage } from "@/lib/require-admin";
import CatalogueEditor from "@/app/components/ui/admin/CatalogueEditor";

export const dynamic = "force-dynamic";
export default async function CataloguePage({params}:{params:Promise<{id:string}>}){
  await requireAdminPage();
  const {id}=await params;
  return <CatalogueEditor id={id}/>;
}
