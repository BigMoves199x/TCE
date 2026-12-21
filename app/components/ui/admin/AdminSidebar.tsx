"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, ChevronRight, Menu, Package, ShoppingBag, UserRound, X , Folders, Tag} from "lucide-react";

type AdminSidebarProps = {
  name: string;
  email: string;
};

const navigation = [
  { name: "Products", href: "/admin/products", icon: Package },
  { name: "Categories", href: "/admin/categories", icon: Folders },
   { name: "Brands", href: "/admin/brands", icon: Tag },
  
];

export default function AdminSidebar({ name, email }: AdminSidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <aside className="relative z-40 border-b border-[#07111F]/10 bg-[#F7F3EA] text-[#07111F] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-b-0 lg:border-r">

      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-5 lg:px-6 lg:py-8">
        <Link href="/admin" className="inline-block">
          <div className="font-bebit text-4xl leading-none tracking-tight">
            TCE<span className="text-[#087F69]">.</span>
          </div>
          <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.16em] text-[#07111F]/60">
            Administration
          </p>
        </Link>

        <button type="button" aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen} aria-controls="admin-navigation" onClick={() => setMobileOpen(!mobileOpen)} className="grid size-11 place-items-center rounded-xl border border-[#07111F]/10 transition hover:bg-[#07111F]/5 lg:hidden">
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      <div id="admin-navigation" className={`${mobileOpen ? "flex" : "hidden"} flex-col px-4 pb-5 lg:flex lg:min-h-0 lg:flex-1 lg:overflow-y-auto`}>

        {/* Navigation */}
        <nav aria-label="Administration navigation" className="space-y-1">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#07111F]/55">
            Catalogue
          </p>

          {navigation.map(({ name, href, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);

            return (
              <Link key={href} href={href} onClick={() => setMobileOpen(false)} aria-current={active ? "page" : undefined} className={`group flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${active ? "bg-[#07111F] text-white" : "text-[#07111F]/70 hover:bg-[#07111F]/5 hover:text-[#07111F]"}`}>
                <Icon className="size-[18px] shrink-0" strokeWidth={1.7} />
                <span className="flex-1">{name}</span>
                {active && <ChevronRight className="size-4 text-white/60" />}
              </Link>
            );
          })}
        </nav>

        {/* Store navigation */}
        <div className="mt-8 border-t border-[#07111F]/10 pt-6">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#07111F]/55">
            Storefront
          </p>

          <Link href="/shop" onClick={() => setMobileOpen(false)} className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm text-[#07111F]/70 transition hover:bg-[#07111F]/5 hover:text-[#07111F]">
            <ShoppingBag className="size-[18px]" strokeWidth={1.7} />
            <span className="flex-1">View store</span>
            <ArrowUpRight className="size-4" />
          </Link>

          <Link href="/account" onClick={() => setMobileOpen(false)} className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm text-[#07111F]/70 transition hover:bg-[#07111F]/5 hover:text-[#07111F]">
            <UserRound className="size-[18px]" strokeWidth={1.7} />
            My account
          </Link>
        </div>

        {/* Administrator profile */}
        <div className="mt-8 lg:mt-auto lg:pt-8">
          <div className="flex items-center gap-3 rounded-2xl border border-[#07111F]/10 bg-white/60 p-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[#07111F] text-sm font-semibold text-white">
              {name.trim().charAt(0).toUpperCase() || "A"}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{name}</p>
              <p className="mt-1 truncate text-xs text-[#07111F]/60" title={email}>{email}</p>
            </div>
          </div>
        </div>

      </div>
    </aside>
  );
}