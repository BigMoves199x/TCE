
"use client";

import { ShoppingBag } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCartDrawerStore } from "@/app/store/useCartDrawerStore";
import { useCartStore } from "@/app/store/useCartStore";

type CartButtonProps = {
  theme?: "light" | "dark";
};

export default function CartButton({ theme = "dark" }: CartButtonProps) {
  const [hasMounted, setHasMounted] = useState(false);
  const [isBouncing, setIsBouncing] = useState(false);
  const [isBadgePulsing, setIsBadgePulsing] = useState(false);

  const frameRef = useRef<number | null>(null);
  const bounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const badgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const totalItems = useCartStore((state) => state.items.reduce((total, item) => total + item.quantity, 0));
  const openCart = useCartDrawerStore((state) => state.openCart);

  const count = hasMounted ? totalItems : 0;
  const isLight = theme === "light";

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    function clearAnimations() {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      if (bounceTimer.current !== null) clearTimeout(bounceTimer.current);
      if (badgeTimer.current !== null) clearTimeout(badgeTimer.current);
    }

    function handleCartItemAdded() {
      clearAnimations();
      setIsBouncing(false);
      setIsBadgePulsing(false);

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      frameRef.current = requestAnimationFrame(() => {
        setIsBouncing(true);
        setIsBadgePulsing(true);

        bounceTimer.current = setTimeout(() => setIsBouncing(false), 600);
        badgeTimer.current = setTimeout(() => setIsBadgePulsing(false), 750);
      });
    }

    window.addEventListener("tce:cart-item-added", handleCartItemAdded);

    return () => {
      clearAnimations();
      window.removeEventListener("tce:cart-item-added", handleCartItemAdded);
    };
  }, []);

  return (
    <button
      type="button"
      data-cart-button
      onClick={openCart}
      aria-label={count > 0 ? `Open cart with ${count} items` : "Open shopping cart"}
      className={`relative grid size-11 shrink-0 place-items-center rounded-full border transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#03CEA4] ${
        isLight
          ? "border-[#07111F]/15 bg-[#07111F]/[0.025] text-[#07111F] hover:border-[#07111F]/30 hover:bg-[#07111F]/[0.06]"
          : "border-white/15 bg-white/[0.04] text-white hover:border-[#03CEA4]/40 hover:bg-[#03CEA4]/10 hover:text-[#03CEA4]"
      } ${isBouncing ? "motion-safe:animate-[cartIconBounce_600ms_cubic-bezier(0.22,1,0.36,1)]" : ""}`}
    >
      <ShoppingBag className="size-[19px]" strokeWidth={1.7} />

      {count > 0 && (
        <span
          className={`absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-[#FB4D3D] px-1 text-[10px] font-bold leading-none text-white ring-2 ${
            isLight ? "ring-[#F7F3EA]" : "ring-[#07111F]"
          } ${isBadgePulsing ? "motion-safe:animate-[cartBadgePulse_700ms_ease-out]" : ""}`}
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </button>
  );
}
