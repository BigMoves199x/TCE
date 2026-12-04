
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  imageUrl: string;
  stock: number;
};

export type CartItem = CartProduct & {
  quantity: number;
};

type CartStore = {
  items: CartItem[];
  addItem: (product: CartProduct, quantity?: number) => void;
  removeItem: (productId: string) => void;
  increaseQuantity: (productId: string) => void;
  decreaseQuantity: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
};

function normalizeQuantity(quantity: number) {
  return Number.isFinite(quantity) ? Math.max(0, Math.floor(quantity)) : 0;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      items: [],

      addItem: (product, quantity = 1) =>
        set((state) => {
          const stock = normalizeQuantity(product.stock);
          const safeQuantity = Math.min(normalizeQuantity(quantity), stock);

          if (stock <= 0 || safeQuantity <= 0) return state;

          const existingItem = state.items.find((item) => item.id === product.id);

          if (existingItem) {
            return {
              items: state.items.map((item) =>
                item.id === product.id
                  ? {
                      ...product,
                      stock,
                      quantity: Math.min(item.quantity + safeQuantity, stock),
                    }
                  : item,
              ),
            };
          }

          return {
            items: [...state.items, { ...product, stock, quantity: safeQuantity }],
          };
        }),

      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== productId),
        })),

      increaseQuantity: (productId) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === productId
              ? { ...item, quantity: Math.min(item.quantity + 1, item.stock) }
              : item,
          ),
        })),

      decreaseQuantity: (productId) =>
        set((state) => ({
          items: state.items
            .map((item) =>
              item.id === productId
                ? { ...item, quantity: item.quantity - 1 }
                : item,
            )
            .filter((item) => item.quantity > 0),
        })),

      setQuantity: (productId, quantity) =>
        set((state) => {
          if (!Number.isFinite(quantity)) return state;

          return {
            items: state.items
              .map((item) =>
                item.id === productId
                  ? { ...item, quantity: Math.min(normalizeQuantity(quantity), item.stock) }
                  : item,
              )
              .filter((item) => item.quantity > 0),
          };
        }),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: "tce-shopping-cart",
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
