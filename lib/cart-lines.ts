// Client-side cart data is a display estimate only, never the authority for payment.
export const VARIANT_CART_ENABLED = false; // Enable only after checkout and reservation integration.

export type CartProduct = {
  id: string; // Always the parent product ID, for legacy checkout compatibility.
  name: string;
  slug: string;
  price: number; // Kobo.
  imageUrl: string;
  stock: number; // Available stock (excluding reservations), supplied by storefront.
  productType?: "SIMPLE" | "VARIABLE";
  variantId?: string | null;
  variantName?: string | null;
  sku?: string | null;
  options?: Record<string, string>;
};

export type CartItem = CartProduct & { cartItemId: string; quantity: number };

export function getCartItemId(product: Pick<CartProduct, "id" | "variantId">): string {
  // Existing simple-product IDs continue to work in other consumers of the store.
  return product.variantId ? "variant:" + JSON.stringify([product.id, product.variantId]) : product.id;
}

export function normalizeQuantity(n: number): number {
  return Number.isFinite(n) ? Math.max(0, Math.min(2_147_483_647, Math.floor(n))) : 0;
}

export function isVariantLine(product: CartProduct): boolean {
  return Boolean(product.variantId) || product.productType === "VARIABLE";
}

export function variantDescription(item: CartProduct): string {
  if (item.variantName?.trim()) return item.variantName;
  return Object.values(item.options ?? {}).filter(Boolean).join(" / ");
}

// Pure operation kept separate so it can be tested without React or Zustand.
export function addCartLine(items: CartItem[], product: CartProduct, quantity = 1): CartItem[] {
  if (!product.id || (product.productType === "VARIABLE" && !product.variantId)) return items;
  if (!Number.isSafeInteger(product.price) || product.price < 0 || product.price > 2_147_483_647) return items;
  const stock = normalizeQuantity(product.stock);
  const requested = Math.min(normalizeQuantity(quantity), stock);
  if (!requested) return items;
  const cartItemId = getCartItemId(product);
  const previous = items.find(item => item.cartItemId === cartItemId);
  const next: CartItem = {
    ...product, stock, cartItemId,
    quantity: Math.min((previous?.quantity ?? 0) + requested, stock),
  };
  return previous ? items.map(item => item.cartItemId === cartItemId ? next : item) : [...items, next];
}

export function changeCartQuantity(items: CartItem[], cartItemId: string, change: (quantity: number) => number): CartItem[] {
  return items.map(item => {
    if (item.cartItemId !== cartItemId) return item;
    const quantity = change(item.quantity);
    return Number.isFinite(quantity) ? { ...item, quantity: Math.min(normalizeQuantity(quantity), normalizeQuantity(item.stock)) } : item;
  }).filter(item => item.quantity > 0);
}

// Recompute line IDs rather than trusting previously persisted identifiers.
export function normalizePersistedCart(value: unknown): CartItem[] {
  if (!value || typeof value !== "object" || !("items" in value) || !Array.isArray(value.items)) return [];
  let items: CartItem[] = [];
  for (const raw of value.items) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    if (typeof r.id !== "string" || !r.id || typeof r.name !== "string" || typeof r.slug !== "string" ||
        typeof r.price !== "number" || typeof r.stock !== "number" || typeof r.quantity !== "number" ||
        typeof r.imageUrl !== "string") continue;
    const variantId = typeof r.variantId === "string" && r.variantId.trim() ? r.variantId : undefined;
    // A variable product without a selected variation is not a valid cart line.
    if (r.productType === "VARIABLE" && !variantId) continue;
    const options = r.options && typeof r.options === "object" && !Array.isArray(r.options)
      ? Object.fromEntries(Object.entries(r.options).filter((entry): entry is [string, string] => typeof entry[1] === "string"))
      : undefined;
    const product: CartProduct = {
      id: r.id, name: r.name, slug: r.slug, price: r.price, stock: r.stock, imageUrl: r.imageUrl,
      productType: variantId || r.productType === "VARIABLE" ? "VARIABLE" : "SIMPLE",
      variantId,
      variantName: typeof r.variantName === "string" ? r.variantName : undefined,
      sku: typeof r.sku === "string" ? r.sku : undefined,
      options,
    };
    items = addCartLine(items, product, r.quantity);
  }
  return items;
}
