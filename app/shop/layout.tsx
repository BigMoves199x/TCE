
import type { ReactNode } from "react";


export default function ShopLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
   

      <div className="min-h-screen bg-[#F7F3EA] pt-[78px] text-[#07111F]">
        {children}
      </div>
    </>
  );
}
