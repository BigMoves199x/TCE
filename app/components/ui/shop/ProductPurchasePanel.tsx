"use client";

import { useState } from "react";
import {
  Check,
  Package,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

import AddToCartButton from "./AddToCartButton";
import ProductGallery from "./ProductGallery";
import ProductSpecifications from "./ProductSpecifications";

import {
  DIMENSIONS,
  type VariantOptions,
} from "@/lib/catalogue-variants";

import type { CartProduct } from "@/lib/cart-lines";

export type StorefrontVariant = {
  id: string;
  name: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  colorHex: string | null;
  imageUrl: string | null;
  images: string[];
  options: VariantOptions;
  isDefault: boolean;
};

export type StorefrontProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string | null;
  category: string;
  brand: string | null;
  sku: string | null;

  price: number;
  compareAtPrice: number | null;

  imageUrl: string;
  images: string[];

  stock: number;
  featured: boolean;
  purchasable: boolean;

  productType: "SIMPLE" | "VARIABLE";
  inventoryMode: "PRODUCT" | "VARIANT";

  variants: StorefrontVariant[];

  attributes: {
    name: string;
    value: string;
    unit: string | null;
  }[];
};

type ProductPurchasePanelProps = {
  product: StorefrontProduct;
};

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(price / 100);
}

function getVariantLabel(variant: StorefrontVariant) {
  const options = DIMENSIONS.map(
    (dimension) => variant.options[dimension],
  ).filter(Boolean);

  return options.length > 0
    ? options.join(" / ")
    : variant.name;
}

function validPrice(price: number) {
  return (
    Number.isSafeInteger(price) &&
    price > 0 &&
    price <= 2_147_483_647
  );
}

function availableVariant(variant: StorefrontVariant) {
  return variant.stock > 0 && validPrice(variant.price);
}

function getInitialVariant(variants: StorefrontVariant[]) {
  return (
    variants.find(
      (variant) =>
        variant.isDefault && availableVariant(variant),
    ) ??
    variants.find(availableVariant) ??
    variants.find((variant) => variant.isDefault) ??
    variants[0] ??
    null
  );
}

export default function ProductPurchasePanel({
  product,
}: ProductPurchasePanelProps) {
  const isVariable = product.productType === "VARIABLE";

  const [selectedVariantId, setSelectedVariantId] =
    useState<string | null>(() =>
      isVariable
        ? getInitialVariant(product.variants)?.id ?? null
        : null,
    );

  const selectedVariant = isVariable
    ? product.variants.find(
        (variant) => variant.id === selectedVariantId,
      ) ?? null
    : null;

  const inventoryCompatible = isVariable
    ? product.inventoryMode === "VARIANT"
    : product.inventoryMode === "PRODUCT";

  const price = selectedVariant?.price ?? product.price;

  const compareAtPrice = selectedVariant
    ? selectedVariant.compareAtPrice
    : product.compareAtPrice;

  const availableStock = !product.purchasable ||
    !inventoryCompatible ||
    !validPrice(price)
      ? 0
      : isVariable
        ? selectedVariant?.stock ?? 0
        : product.stock;

  const sku = selectedVariant?.sku ?? (
    isVariable ? null : product.sku
  );

  const galleryImage =
    selectedVariant?.imageUrl ||
    selectedVariant?.images[0] ||
    product.imageUrl;

  const galleryImages = Array.from(
    new Set(
      [
        galleryImage,
        ...(selectedVariant?.images ?? []),
        ...product.images,
      ].filter(Boolean),
    ),
  );

  const showDiscount =
    compareAtPrice !== null &&
    compareAtPrice > price &&
    validPrice(price);

  const discountPercentage = showDiscount
    ? Math.round(
        ((compareAtPrice - price) / compareAtPrice) * 100,
      )
    : 0;

  const cartProduct: CartProduct = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    price,
    imageUrl: galleryImage,
    stock: availableStock,
    productType: product.productType,

    variantId: selectedVariant?.id ?? null,

    variantName: selectedVariant
      ? getVariantLabel(selectedVariant)
      : null,

    sku,

    options: selectedVariant
      ? Object.fromEntries(
          Object.entries(selectedVariant.options).filter(
            (entry): entry is [string, string] =>
              typeof entry[1] === "string",
          ),
        )
      : undefined,
  };

  return (
    <div className="grid gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16">

      {/* PRODUCT GALLERY */}

      <div>
        <ProductGallery
          key={`${product.id}-${selectedVariant?.id ?? "base"}`}
          name={product.name}
          imageUrl={galleryImage}
          images={galleryImages}
        />

        <ProductSpecifications
          attributes={product.attributes}
        />

        <section className="mt-8 rounded-2xl border border-white/[0.08] p-6">
          <h2 className="text-lg font-medium text-white">
            Product description
          </h2>

          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-white/55">
            {product.description}
          </p>
        </section>
      </div>

      {/* PURCHASE INFORMATION */}

      <div className="lg:sticky lg:top-8 lg:self-start">

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-white/60">
            {product.category}
          </span>

          {product.featured && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAC435]/10 px-3.5 py-1.5 text-xs text-[#EAC435]">
              <Sparkles className="size-3.5" />
              Featured product
            </span>
          )}
        </div>

        <div className="mt-6">

          <p className="text-xs font-medium uppercase tracking-[0.24em] text-[#03CEA4]">
            {product.brand ?? "The Creative Explorer"}
          </p>

          <h1 className="mt-3 text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
            {product.name}
          </h1>

          {sku && (
            <p className="mt-3 text-xs text-white/40">
              SKU: {sku}
            </p>
          )}

          <div
            aria-live="polite"
            className="mt-6 flex flex-wrap items-center gap-3"
          >
            <span className="text-3xl font-semibold text-white">
              {formatPrice(price)}
            </span>

            {showDiscount && (
              <>
                <span className="text-lg text-white/35 line-through">
                  {formatPrice(compareAtPrice)}
                </span>

                <span className="rounded-full bg-[#FB4D3D]/10 px-3 py-1 text-xs font-medium text-[#FB4D3D]">
                  Save {discountPercentage}%
                </span>
              </>
            )}
          </div>

          {product.shortDescription && (
            <p className="mt-5 text-sm leading-7 text-white/55">
              {product.shortDescription}
            </p>
          )}
        </div>

        {/* VARIANT OPTIONS */}

        {isVariable && (
          <fieldset className="mt-8 border-t border-white/10 pt-6">

            <legend className="text-sm font-semibold text-white">
              Select an option
            </legend>

            {product.variants.length === 0 ? (
              <p className="mt-4 text-sm text-[#EAC435]">
                Product options are currently unavailable.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">

                {product.variants.map((variant) => {
                  const selected =
                    selectedVariantId === variant.id;

                  const soldOut =
                    !availableVariant(variant);

                  const validColor =
                    variant.colorHex &&
                    /^#[0-9a-f]{6}$/i.test(
                      variant.colorHex,
                    );

                  return (
                    <label
                      key={variant.id}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 transition-colors ${
                        selected
                          ? "border-[#03CEA4] bg-[#03CEA4]/[0.07]"
                          : "border-white/10 bg-white/[0.025] hover:border-white/25"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`variant-${product.id}`}
                        value={variant.id}
                        checked={selected}
                        onChange={() =>
                          setSelectedVariantId(variant.id)
                        }
                        className="sr-only"
                      />

                      <div className="flex min-w-0 items-center gap-3">

                        {validColor && (
                          <span
                            aria-hidden="true"
                            className="size-6 shrink-0 rounded-full border border-white/15"
                            style={{
                              backgroundColor:
                                variant.colorHex!,
                            }}
                          />
                        )}

                        <div>
                          <p className="text-sm font-medium text-white/85">
                            {getVariantLabel(variant)}
                          </p>

                          <p className="mt-1 text-xs text-white/40">
                            {soldOut
                              ? "Unavailable"
                              : `${variant.stock} available`}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <span className="text-sm font-medium text-white">
                          {formatPrice(variant.price)}
                        </span>

                        {selected && (
                          <Check className="size-4 text-[#03CEA4]" />
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>
        )}

        {/* STOCK STATUS */}

        <div
          aria-live="polite"
          className="mt-6 flex items-center gap-2.5 text-sm"
        >
          <Package className="size-4 text-white/40" />

          {availableStock <= 0 ? (
            <span className="text-[#FB4D3D]">
              Currently unavailable
            </span>
          ) : availableStock <= 5 ? (
            <span className="text-[#EAC435]">
              Only {availableStock} remaining
            </span>
          ) : (
            <span className="text-[#03CEA4]">
              {availableStock} in stock
            </span>
          )}
        </div>

        {/* CART */}

        <div className="mt-7 border-y border-white/10 py-7">

          {!product.purchasable ? (
            <p className="text-sm text-[#EAC435]">
              This product is not currently available for
              purchase.
            </p>
          ) : !inventoryCompatible ? (
            <p className="text-sm text-[#EAC435]">
              Product availability is being updated.
            </p>
          ) : (
            <AddToCartButton
              key={`${product.id}-${selectedVariant?.id ?? "base"}`}
              product={cartProduct}
            />
          )}

        </div>

        {/* CUSTOMER ASSURANCES */}

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">

          <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4">
            <ShieldCheck className="size-5 text-[#03CEA4]" />

            <p className="mt-3 text-xs font-medium text-white/80">
              Secure payment
            </p>

            <p className="mt-1 text-xs text-white/40">
              Protected checkout
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4">
            <Truck className="size-5 text-[#03CEA4]" />

            <p className="mt-3 text-xs font-medium text-white/80">
              Nationwide delivery
            </p>

            <p className="mt-1 text-xs text-white/40">
              Delivery across Nigeria
            </p>
          </div>

        </div>

        <p className="mt-5 text-xs leading-6 text-white/40">
          Final prices, stock availability and delivery
          charges are confirmed during checkout.
        </p>

      </div>
    </div>
  );
}