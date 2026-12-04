
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Package } from "lucide-react";
import { getCategoryByValue } from "@/lib/shop-categories";
import { formatPrice } from "@/lib/format-price";
import AddToCartButton from "./AddToCartButton";

export type ShopProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  images: string[];
  stock: number;
  featured: boolean;
};

type ProductCardProps = {
  product: ShopProduct;
  variant?: "default" | "compact" | "campaign";
  theme?: "light" | "dark";
};

export { formatPrice };

export default function ProductCard({
  product,
  variant = "default",
  theme = "dark",
}: ProductCardProps) {
  const category = getCategoryByValue(product.category);
  const categoryName = category?.name ?? product.category.toLowerCase().replaceAll("_", " ");
  const isLight = theme === "light";
  const isCompact = variant === "compact";
  const soldOut = product.stock <= 0;

  return (
    <article
      data-product-card
      className={`group flex h-full min-w-0 flex-col ${isLight ? "text-[#07111F]" : "text-white"}`}
    >

      {/* PRODUCT IMAGE */}
      <Link
        href={`/shop/${product.slug}`}
        aria-label={`View ${product.name}`}
        className={`relative block overflow-hidden rounded-[1.1rem] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#345995] ${isLight ? "bg-[#EAE4D8]" : "bg-white/[0.045]"}`}
      >

        <div
          data-product-image
          className={`relative overflow-hidden ${variant === "campaign" ? "aspect-square" : "aspect-[4/5]"}`}
        >

          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.045]"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
              <span className="font-bebit text-5xl tracking-tight opacity-30">TCE</span>
              <span className="text-[9px] font-semibold uppercase tracking-[0.2em] opacity-40">
                The Creative Explorer
              </span>
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/[0.06] via-transparent to-transparent" />

        </div>

        {/* FEATURED LABEL */}
        {product.featured && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-[#F7F3EA]/95 px-3 py-2 text-[8px] font-bold uppercase tracking-[0.08em] text-[#07111F] backdrop-blur-md sm:left-4 sm:top-4 sm:text-[9px]">
            TCE Selection
          </span>
        )}

        {/* SOLD OUT */}
        {soldOut && (
          <div className="absolute inset-0 grid place-items-center bg-[#07111F]/25">
            <span className="rounded-full bg-[#07111F] px-4 py-2 text-xs font-semibold text-white">
              Sold out
            </span>
          </div>
        )}

        {/* PRODUCT LINK INDICATOR */}
        <span className="absolute bottom-3 right-3 grid size-9 place-items-center rounded-full bg-[#F7F3EA] text-[#07111F] shadow-sm transition-colors duration-300 group-hover:bg-[#EAC435] sm:bottom-4 sm:right-4 sm:size-11">
          <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>

      </Link>

      {/* PRODUCT DETAILS */}
      <div className="flex flex-1 flex-col pt-4 sm:pt-5">

        <div className="flex items-center gap-2">

          <span
            style={{ backgroundColor: category?.accent ?? "#EAC435" }}
            className="size-1.5 shrink-0 rounded-full"
          />

          <span className={`text-[9px] font-semibold uppercase tracking-[0.12em] sm:text-[10px] ${isLight ? "text-[#07111F]/55" : "text-white/50"}`}>
            {categoryName}
          </span>

        </div>

        <Link
          href={`/shop/${product.slug}`}
          className={`mt-2 line-clamp-2 text-sm font-semibold leading-snug tracking-[-0.025em] transition-colors sm:text-lg ${isLight ? "hover:text-[#345995]" : "hover:text-[#03CEA4]"}`}
        >
          {product.name}
        </Link>

        {!isCompact && (
          <p className={`mt-2 line-clamp-2 text-xs leading-6 sm:text-sm ${isLight ? "text-[#07111F]/55" : "text-white/50"}`}>
            {product.description}
          </p>
        )}

        <div className="mt-auto pt-4">

          <div className="flex flex-wrap items-center justify-between gap-2">

            <p className="text-base font-semibold tracking-[-0.035em] sm:text-xl">
              {formatPrice(product.price)}
            </p>

            {!isCompact && (
              <span className={`flex items-center gap-1.5 text-[10px] ${isLight ? "text-[#07111F]/50" : "text-white/45"}`}>
                <Package className="size-3.5" />

                {soldOut
                  ? "Unavailable"
                  : product.stock <= 5
                    ? `${product.stock} remaining`
                    : "In stock"}
              </span>
            )}

          </div>

          {isCompact && product.stock > 0 && product.stock <= 5 && (
            <p className={`mt-1 text-[10px] ${isLight ? "text-[#CA1551]" : "text-[#EAC435]"}`}>
              {product.stock} remaining
            </p>
          )}

          <div className="mt-4">
            <AddToCartButton
              product={{
                id: product.id,
                name: product.name,
                slug: product.slug,
                price: product.price,
                imageUrl: product.imageUrl,
                stock: product.stock,
              }}
              variant="compact"
              theme={theme}
            />
          </div>

        </div>
      </div>

    </article>
  );
}
