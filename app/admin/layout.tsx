import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { UserRole } from "@/app/generated/prisma/enums";
import AdminSidebar from "@/app/components/ui/admin/AdminSidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/sign-in?callbackUrl=%2Fadmin");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true, name: true, email: true },
  });

  if (!user || user.role !== UserRole.ADMIN) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-[#F7F3EA] text-[#07111F] lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <AdminSidebar name={user.name || "Administrator"} email={user.email} />

      <div className="min-w-0 bg-[#07111F] text-white">
        {children}
      </div>
    </div>
  );
}