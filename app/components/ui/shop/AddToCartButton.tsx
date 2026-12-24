"use client";

import { ArrowUpRight, Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCartDrawerStore } from "@/app/store/useCartDrawerStore";
import { useCartStore, type CartProduct } from "@/app/store/useCartStore";
import { getCartItemId, isVariantLine, VARIANT_CART_ENABLED } from "@/lib/cart-lines";

type AddToCartButtonProps = {
  product: CartProduct;
  variant?: "default" | "compact" | "campaign";
  theme?: "light" | "dark";
  openDrawer?: boolean;
};

const FLYING_ANIMATION_DURATION = 650;

function flyProductToCart(imageUrl: string, sourceElement: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    const cartButton = Array.from(document.querySelectorAll<HTMLElement>("[data-cart-button]")).find((element) => element.getBoundingClientRect().width > 0);

    if (!cartButton || !imageUrl || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      resolve();
      return;
    }

    const sourceRect = sourceElement.getBoundingClientRect();
    const cartRect = cartButton.getBoundingClientRect();

    const startX = sourceRect.left + sourceRect.width / 2;
    const startY = sourceRect.top + sourceRect.height / 2;
    const endX = cartRect.left + cartRect.width / 2;
    const endY = cartRect.top + cartRect.height / 2;

    const deltaX = endX - startX;
    const deltaY = endY - startY;

    const image = document.createElement("img");

    image.src = imageUrl;
    image.alt = "";
    image.setAttribute("aria-hidden", "true");

    Object.assign(image.style, {
      position: "fixed",
      left: `${startX - 38}px`,
      top: `${startY - 38}px`,
      width: "76px",
      height: "76px",
      objectFit: "cover",
      borderRadius: "18px",
      pointerEvents: "none",
      zIndex: "9999",
      boxShadow: "0 12px 35px rgba(7,17,31,0.25)",
      border: "2px solid rgba(255,255,255,0.8)",
    });

    document.body.appendChild(image);

    let finished = false;
    let timeout: ReturnType<typeof setTimeout>;

    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      image.remove();
      resolve();
    }

    timeout = setTimeout(finish, FLYING_ANIMATION_DURATION + 150);

    image.onerror = finish;

    try {
      const animation = image.animate(
        [
          {
            transform: "translate3d(0,0,0) scale(1) rotate(0deg)",
            opacity: 1,
          },
          {
            transform: `translate3d(${deltaX * 0.45}px,${deltaY * 0.25 - 100}px,0) scale(0.82) rotate(5deg)`,
            opacity: 0.95,
            offset: 0.45,
          },
          {
            transform: `translate3d(${deltaX}px,${deltaY}px,0) scale(0.18) rotate(12deg)`,
            opacity: 0.15,
          },
        ],
        {
          duration: FLYING_ANIMATION_DURATION,
          easing: "cubic-bezier(0.22,1,0.36,1)",
          fill: "forwards",
        },
      );

      animation.onfinish = finish;
      animation.oncancel = finish;
    } catch {
      finish();
    }
  });
}

export default function AddToCartButton({
  product,
  variant = "default",
  theme = "dark",
  openDrawer = true,
}: AddToCartButtonProps) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);

  const buttonRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(false);
  const busyRef = useRef(false);

  const addItem = useCartStore((state) => state.addItem);
  const openCart = useCartDrawerStore((state) => state.openCart);

  const cartItemId = getCartItemId(product);
  const selectionRequired = product.productType === "VARIABLE" && !product.variantId;
  const variantUnavailable = !VARIANT_CART_ENABLED && isVariantLine(product);
  const storedQuantity = useCartStore(
    (state) => state.items.find((item) => item.cartItemId === cartItemId)?.quantity ?? 0,
  );

  const quantityInCart = hasMounted ? storedQuantity : 0;
  const remainingStock = Math.max(0, product.stock - quantityInCart);

  const soldOut = product.stock <= 0;
  const cartLimitReached = !soldOut && remainingStock <= 0;
  const selectedQuantity = Math.max(1, Math.min(quantity, remainingStock));
  const maximumSelected = selectedQuantity >= remainingStock;
  const isCompact = variant === "compact";
  const isCampaign = variant === "campaign";
  const isLight = theme === "light";

  useEffect(() => {
    mountedRef.current = true;
    setHasMounted(true);

    return () => {
      mountedRef.current = false;
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    setAdded(false);
    setQuantity(1);
  }, [cartItemId]);

  async function handleAddToCart() {
    if (busyRef.current || soldOut || cartLimitReached || selectionRequired || variantUnavailable || !buttonRef.current) return;

    const currentQuantity = useCartStore.getState().items.find((item) => item.cartItemId === cartItemId)?.quantity ?? 0;
    const available = Math.max(0, product.stock - currentQuantity);
    const requestedQuantity = isCompact ? 1 : Math.min(selectedQuantity, available);

    if (requestedQuantity <= 0 || available <= 0) return;

    busyRef.current = true;
    setIsAnimating(true);

    if (timerRef.current !== null) clearTimeout(timerRef.current);

    addItem(product, requestedQuantity);

    const updatedQuantity = useCartStore.getState().items.find((item) => item.cartItemId === cartItemId)?.quantity ?? 0;

    if (updatedQuantity <= currentQuantity) {
      busyRef.current = false;
      setIsAnimating(false);
      return;
    }

    const sourceElement =
      buttonRef.current.closest("[data-product-card]")?.querySelector<HTMLElement>("[data-product-image]") ??
      document.querySelector<HTMLElement>("[data-product-main-image]") ??
      buttonRef.current;

    try {
      await flyProductToCart(product.imageUrl, sourceElement);

      window.dispatchEvent(new CustomEvent("tce:cart-item-added"));

      if (openDrawer) openCart();

      if (mountedRef.current) {
        setAdded(true);
        setQuantity(1);

        timerRef.current = setTimeout(() => {
          setAdded(false);
        }, 1800);
      }
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setIsAnimating(false);
    }
  }

  const disabled = selectionRequired || variantUnavailable || soldOut || cartLimitReached || isAnimating || !hasMounted;

  const buttonLabel = variantUnavailable
    ? "Coming soon"
    : selectionRequired
      ? "Select a variant"
      : soldOut
    ? "Sold out"
    : isAnimating
      ? "Adding..."
      : added
        ? "Added to cart"
        : cartLimitReached
          ? "Maximum in cart"
          : isCampaign
            ? "Add painting pack to cart"
            : "Add to cart";

  const buttonStyle = added
    ? "bg-[#03CEA4] text-[#07111F]"
    : soldOut || cartLimitReached || selectionRequired || variantUnavailable
      ? isLight
        ? "bg-[#07111F]/[0.06] text-[#07111F]/40"
        : "bg-white/10 text-white/40"
      : isCampaign
        ? "bg-[#EAC435] text-[#07111F] hover:bg-[#03CEA4]"
        : isLight
          ? "bg-[#07111F] text-white hover:bg-[#345995]"
          : "bg-[#03CEA4] text-[#07111F] hover:bg-[#EAC435]";

  return (
    <div className={isCompact ? "w-full" : "w-full space-y-3"}>

      <div className={`flex items-stretch ${isCompact ? "" : "gap-3"}`}>

        {!isCompact && !soldOut && !cartLimitReached && !selectionRequired && !variantUnavailable && (
          <div className={`flex shrink-0 items-center rounded-full border px-1 ${isLight ? "border-[#07111F]/15 text-[#07111F]" : "border-white/15 text-white"}`}>

            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={selectedQuantity <= 1 || isAnimating}
              onClick={() => setQuantity(Math.max(1, selectedQuantity - 1))}
              className="grid size-10 place-items-center rounded-full transition-colors hover:bg-current/5 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <Minus className="size-4" />
            </button>

            <span aria-live="polite" className="min-w-7 text-center text-sm font-semibold tabular-nums">
              {selectedQuantity}
            </span>

            <button
              type="button"
              aria-label="Increase quantity"
              disabled={maximumSelected || isAnimating}
              onClick={() => setQuantity(Math.min(remainingStock, selectedQuantity + 1))}
              className="grid size-10 place-items-center rounded-full transition-colors hover:bg-current/5 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <Plus className="size-4" />
            </button>

          </div>
        )}

        <button
          ref={buttonRef}
          type="button"
          onClick={handleAddToCart}
          disabled={disabled}
          aria-busy={isAnimating}
          className={`group relative flex min-w-0 flex-1 items-center justify-center gap-2 overflow-hidden rounded-full font-semibold transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#345995] disabled:cursor-not-allowed ${isCompact ? "min-h-10 px-3 text-[11px] sm:text-xs" : "min-h-[54px] px-4 text-xs sm:px-6 sm:text-sm"} ${buttonStyle}`}
        >

          {added ? (
            <Check className="size-4 shrink-0" />
          ) : isCompact ? (
            <Plus className="size-4 shrink-0" />
          ) : (
            <ShoppingBag className="size-4 shrink-0" />
          )}

          <span>{buttonLabel}</span>

          {isCampaign && !soldOut && !cartLimitReached && (
            <ArrowUpRight className="size-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          )}

        </button>
      </div>

      {!isCompact && (
        <div aria-live="polite" className={`text-xs leading-5 ${isLight ? "text-[#07111F]/55" : "text-white/50"}`}>

          {variantUnavailable ? "Variant purchases are not available yet." : selectionRequired ? "Choose an available option first." : soldOut ? "This item is currently unavailable." : null}

          {!variantUnavailable && !selectionRequired && cartLimitReached && "All available stock is already in your cart."}

          {!variantUnavailable && !selectionRequired && !soldOut && !cartLimitReached && maximumSelected && "Maximum available quantity selected."}

        </div>
      )}

    </div>
  );
}
