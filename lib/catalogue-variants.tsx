// Shared, dependency-free client/server helpers. Prices in the database are kobo.
export const MAX_VARIANTS = 60;
export const MAX_ATTRIBUTES = 50;
export const MAX_INT = 2147483647;
export type AttributeDraft = { name: string; value: string; unit: string; isFilterable: boolean };
export type VariantStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";
export const DIMENSIONS = ["Colour", "Size", "Volume", "Material", "Pack size"] as const;
export type Dimension = typeof DIMENSIONS[number];
export type VariantOptions = Partial<Record<Dimension, string>>;
export type VariantDraft = {
  id?: string; name: string; sku: string; barcode: string;
  price: string; compareAtPrice: string; costPrice: string;
  stock: string; reservedStock: number; lowStockAlert: string;
  colorHex: string; weightInGrams: string; imageUrl: string;
  options: VariantOptions; status: VariantStatus; isDefault: boolean;
};
export const clean = (s: string) => s.trim().replace(/\s+/g, " ");
export const optionKey = (options: VariantOptions) =>
  JSON.stringify(DIMENSIONS.map(d => clean(options[d] ?? "").toLowerCase()));
export function kobo(s: string, allowZero = false) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(s.trim())) return null;
  const n = Math.round(Number(s) * 100);
  return Number.isSafeInteger(n) && n >= (allowZero ? 0 : 1) && n <= MAX_INT ? n : null;
}
export function whole(s: string, min = 0) {
  if (!/^\d+$/.test(s.trim())) return null;
  const n = Number(s);
  return Number.isSafeInteger(n) && n >= min && n <= MAX_INT ? n : null;
}
export function combinations(axes: Partial<Record<Dimension, string>>): VariantOptions[] {
  let result: VariantOptions[] = [{}];
  let count = 0;
  for (const dimension of DIMENSIONS) {
    const values = Array.from(new Map((axes[dimension] ?? "").split(",").map(clean).filter(Boolean).map(v => [v.toLowerCase(), v])).values());
    if (!values.length) continue;
    if (values.some(v => v.length > 80) || (dimension === "Pack size" && values.some(v => whole(v, 1) === null))) throw new Error("Invalid option value. Pack size must be a positive whole number.");
    count++;
    if (result.length * values.length > MAX_VARIANTS) throw new Error("Generate no more than 60 combinations at once.");
    result = result.flatMap(row => values.map(value => ({ ...row, [dimension]: value })));
  }
  return count ? result : [];
}
export function skuSuffix(options: VariantOptions) {
  return DIMENSIONS.map(d => (options[d] ?? "").toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "")).filter(Boolean).join("-");
}
export function blankVariant(options: VariantOptions = {}, prefix = "", price = ""): VariantDraft {
  return { name: DIMENSIONS.map(d => options[d]).filter(Boolean).join(" / "), sku: [prefix, skuSuffix(options)].filter(Boolean).join("-").slice(0,100), barcode: "", price,
    compareAtPrice: "", costPrice: "", stock: "0", reservedStock: 0, lowStockAlert: "5", colorHex: "", weightInGrams: "", imageUrl: "", options, status: "ACTIVE", isDefault: false };
}
