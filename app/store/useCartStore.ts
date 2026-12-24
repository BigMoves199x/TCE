"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addCartLine, changeCartQuantity, normalizePersistedCart, isVariantLine, VARIANT_CART_ENABLED, type CartProduct, type CartItem } from "@/lib/cart-lines";

export type { CartProduct, CartItem } from "@/lib/cart-lines";
export { getCartItemId } from "@/lib/cart-lines";

type CartStore = {
  items: CartItem[];
  addItem: (product: CartProduct, quantity?: number) => void;
  removeItem: (cartItemId: string) => void;
  increaseQuantity: (cartItemId: string) => void;
  decreaseQuantity: (cartItemId: string) => void;
  setQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
};
type PersistedCart = Pick<CartStore, "items">;

export const useCartStore = create<CartStore>()(
  persist<CartStore, [], [], PersistedCart>(
    (set) => ({
      items: [],
      addItem: (product, quantity = 1) =>
        set((state) => {
          // Do not expose real variant purchases to the legacy checkout.
          if (!VARIANT_CART_ENABLED && isVariantLine(product)) return state;
          const items = addCartLine(state.items, product, quantity);
          return items === state.items ? state : { items };
        }),
      removeItem: (cartItemId) =>
        set((state) => ({ items: state.items.filter(item => item.cartItemId !== cartItemId) })),
      increaseQuantity: (cartItemId) =>
        set((state) => ({ items: changeCartQuantity(state.items, cartItemId, n => n + 1) })),
      decreaseQuantity: (cartItemId) =>
        set((state) => ({ items: changeCartQuantity(state.items, cartItemId, n => n - 1) })),
      setQuantity: (cartItemId, quantity) =>
        set((state) => {
          if (!Number.isFinite(quantity)) return state;
          return { items: changeCartQuantity(state.items, cartItemId, () => quantity) };
        }),
      clearCart: () => set({ items: [] }),
    }),
    {
      name: "tce-shopping-cart",
      version: 1,
      partialize: (state) => ({ items: state.items }),
      migrate: (persisted, _version) => ({ items: normalizePersistedCart(persisted) }),
      merge: (persisted, current) => ({ ...current, items: normalizePersistedCart(persisted) }),
    },
  ),
);
