"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  ArrowLeft,
  ArrowRight,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";

import { useCartStore } from "@/app/store/useCartStore";
import { formatPrice } from "@/lib/format-price";
import { isVariantLine, variantDescription, VARIANT_CART_ENABLED } from "@/lib/cart-lines";

export default function CartPageContent() {
  const [hasMounted, setHasMounted] = useState(false);

  const items = useCartStore((state) => state.items);
  const variantCheckoutBlocked = !VARIANT_CART_ENABLED && items.some(isVariantLine);
  const increaseQuantity = useCartStore((state) => state.increaseQuantity);
  const decreaseQuantity = useCartStore((state) => state.decreaseQuantity);
  const removeItem = useCartStore((state) => state.removeItem);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  const totalItems = items.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  if (!hasMounted) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#F7F3EA]">
        <div className="size-8 animate-spin rounded-full border-2 border-[#07111F]/10 border-t-[#07111F]" />
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="flex min-h-[80vh] items-center justify-center bg-[#F7F3EA] px-6 text-[#07111F]">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-7 grid size-24 place-items-center rounded-full border border-[#07111F]/10 bg-white/60">
            <ShoppingBag className="size-10 text-[#07111F]/40" />
          </div>

          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#07111F]/50">
            The Creative Explorer
          </p>

          <h1 className="text-4xl font-semibold tracking-tight">
            Your cart is empty.
          </h1>

          <p className="mt-4 text-sm leading-7 text-[#07111F]/60">
            Discover original artwork, painting packs and creative
            essentials for your next exploration.
          </p>

          <Link
            href="/shop"
            className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#07111F] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#345995]"
          >
            Explore the shop
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F7F3EA] text-[#07111F]">
      <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 lg:px-14 lg:py-16">

        {/* Page header */}
        <Link
          href="/shop"
          className="mb-8 inline-flex items-center gap-2 text-sm text-[#07111F]/60 transition hover:text-[#07111F]"
        >
          <ArrowLeft className="size-4" />
          Continue shopping
        </Link>

        <div className="border-b border-[#07111F]/10 pb-8">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#07111F]/50">
            Your creative collection
          </p>

          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Shopping cart<span className="text-[#CA1551]">.</span>
          </h1>

          <p className="mt-3 text-sm text-[#07111F]/60">
            {totalItems} {totalItems === 1 ? "item" : "items"} selected
          </p>
        </div>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)] lg:gap-12">

          {/* Cart products */}
          <section className="space-y-4">
            {items.map((item) => (
              <article
                key={item.cartItemId}
                className="rounded-2xl border border-[#07111F]/10 bg-white/60 p-4 sm:p-5"
              >
                <div className="flex gap-4 sm:gap-6">

                  {/* Product image */}
                  <Link
                    href={`/shop/${item.slug}`}
                    className="group relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-xl bg-[#07111F]/5 sm:w-36"
                  >
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        sizes="(max-width: 640px) 96px, 144px"
                        className="object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="grid h-full place-items-center">
                        <ShoppingBag className="size-7 text-[#07111F]/30" />
                      </div>
                    )}
                  </Link>

                  {/* Product information */}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/shop/${item.slug}`}
                          className="text-base font-semibold leading-tight transition hover:text-[#345995] sm:text-xl"
                        >
                          {item.name}
                        </Link>

                        {item.variantId && (
                          <p className="mt-1 text-xs leading-5 text-[#07111F]/60">
                            {variantDescription(item) || "Selected variation"}
                            {item.sku && <span className="block">SKU: {item.sku}</span>}
                          </p>
                        )}

                        <p className="mt-2 text-sm font-medium text-[#07111F]/60">
                          {formatPrice(item.price)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.cartItemId)}
                        aria-label={`Remove ${item.name} ${variantDescription(item)}`.trim()}
                        className="grid size-9 shrink-0 place-items-center rounded-full text-[#07111F]/40 transition hover:bg-red-500/10 hover:text-red-500"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>

                    {/* Quantity and product total */}
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
                      <div className="flex items-center rounded-full border border-[#07111F]/10 bg-[#F7F3EA] p-1">
                        <button
                          type="button"
                          onClick={() => decreaseQuantity(item.cartItemId)}
                          disabled={item.quantity <= 1}
                          aria-label={`Decrease ${item.name} ${variantDescription(item)} quantity`}
                          className="grid size-8 place-items-center rounded-full transition hover:bg-[#07111F]/5 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Minus className="size-4" />
                        </button>

                        <span className="min-w-8 text-center text-sm font-semibold">
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() => increaseQuantity(item.cartItemId)}
                          disabled={item.quantity >= item.stock}
                          aria-label={`Increase ${item.name} ${variantDescription(item)} quantity`}
                          className="grid size-8 place-items-center rounded-full transition hover:bg-[#07111F]/5 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Plus className="size-4" />
                        </button>
                      </div>

                      <p className="text-base font-semibold sm:text-lg">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </div>

                    {item.quantity >= item.stock && (
                      <p className="mt-2 text-right text-xs text-[#CA1551]">
                        Maximum available stock selected
                      </p>
                    )}
                  </div>
                </div>
              </article>
            ))}

            {/* Delivery information */}
            <div className="flex items-start gap-4 rounded-2xl border border-[#07111F]/10 p-5">
              <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[#03CEA4]/15">
                <PackageCheck className="size-5" />
              </div>

              <div>
                <h3 className="text-sm font-semibold">
                  Prepared with care.
                </h3>

                <p className="mt-1 text-xs leading-6 text-[#07111F]/60">
                  Delivery options and applicable charges will be
                  confirmed during checkout.
                </p>
              </div>
            </div>
          </section>

          {/* Order summary */}
          <aside className="h-fit rounded-3xl border border-[#07111F]/10 bg-white/70 p-6 sm:p-8 lg:sticky lg:top-[102px]">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-[#07111F]/45">
              Your selection
            </p>

            <h2 className="text-2xl font-semibold tracking-tight">
              Order summary
            </h2>

            <div className="mt-8 space-y-4 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-[#07111F]/60">
                  Subtotal ({totalItems} items)
                </span>

                <span className="font-semibold">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[#07111F]/60">
                  Delivery
                </span>

                <span className="text-right text-xs text-[#07111F]/50">
                  Calculated at checkout
                </span>
              </div>
            </div>

            <hr className="my-7 border-[#07111F]/10" />

            <div className="flex items-center justify-between gap-4">
              <span className="font-semibold">
                Estimated total
              </span>

              <span className="text-2xl font-semibold tracking-tight">
                {formatPrice(subtotal)}
              </span>
            </div>

            <p className="mt-3 text-xs leading-5 text-[#07111F]/50">
              Excludes delivery and any applicable taxes.
            </p>

            {variantCheckoutBlocked ? (
              <div role="status" className="mt-7 rounded-xl border border-amber-400/40 bg-amber-50 p-3 text-sm text-amber-900">
                Variant checkout is not available yet. Remove variant items to continue with simple products.
              </div>
            ) : (
            <Link
              href="/shop/checkout"
              className="mt-7 flex w-full items-center justify-center gap-3 rounded-full bg-[#07111F] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#345995]"
            >
              Proceed to checkout
              <ArrowRight className="size-4" />
            </Link>
            )}

            <Link
              href="/shop"
              className="mt-3 flex w-full items-center justify-center rounded-full border border-[#07111F]/10 px-6 py-3.5 text-sm font-medium transition hover:bg-[#07111F]/5"
            >
              Continue exploring
            </Link>

            <div className="mt-6 flex items-center justify-center gap-2 border-t border-[#07111F]/10 pt-5">
              <ShieldCheck className="size-4 text-[#07111F]/50" />

              <p className="text-xs text-[#07111F]/50">
                Review your order before payment
              </p>
            </div>
          </aside>
        </div>

        {/* Brand signature */}
        <div className="mt-16 border-t border-[#07111F]/10 pt-8 text-center">
          <p className="text-sm font-semibold">
            Explore Creativity. Build Innovation.
          </p>

          <p className="mt-2 text-xs text-[#07111F]/45">
            The Creative Explorer
          </p>
        </div>
      </div>
    </main>
  );
}