import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import ProductCard from "@/app/components/ui/shop/ProductCard";

import ProductPurchasePanel, {
  type StorefrontProduct,
} from "@/app/components/ui/shop/ProductPurchasePanel";

import { prisma } from "@/lib/prisma";
import { getAdminUser } from "@/lib/require-admin";

import {
  DIMENSIONS,
  type VariantOptions,
} from "@/lib/catalogue-variants";

type ProductPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const dynamic = "force-dynamic";

function availableStock(
  stock: number,
  reservedStock: number,
) {
  return Math.max(0, stock - reservedStock);
}

function readVariantOptions(value: unknown): VariantOptions {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return {};
  }

  const raw = value as Record<string, unknown>;

  const options: VariantOptions = {};

  for (const dimension of DIMENSIONS) {
    const option = raw[dimension];

    if (
      typeof option === "string" &&
      option.trim().length > 0
    ) {
      options[dimension] = option.trim();
    }
  }

  return options;
}

export default async function ProductPage({
  params,
}: ProductPageProps) {
  const { slug } = await params;

  const product = await prisma.product.findUnique({
    where: {
      slug,
    },

    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      shortDescription: true,

      sku: true,
      price: true,
      compareAtPrice: true,

      category: true,
      categoryId: true,

      productType: true,
      inventoryMode: true,

      imageUrl: true,
      images: true,

      stock: true,
      reservedStock: true,

      featured: true,
      status: true,

      catalogueCategory: {
        select: {
          name: true,
        },
      },

      brand: {
        select: {
          name: true,
          isActive: true,
        },
      },

      attributes: {
        select: {
          name: true,
          value: true,
          unit: true,
        },

        orderBy: [
          { sortOrder: "asc" },
          { name: "asc" },
        ],
      },

      productImages: {
        where: {
          variantId: null,
        },

        select: {
          url: true,
          isPrimary: true,
        },

        orderBy: [
          { isPrimary: "desc" },
          { sortOrder: "asc" },
        ],
      },

      variants: {
        where: {
          status: "ACTIVE",
        },

        select: {
          id: true,
          name: true,
          sku: true,

          price: true,
          compareAtPrice: true,

          stock: true,
          reservedStock: true,

          color: true,
          colorHex: true,
          size: true,
          material: true,
          packSize: true,

          options: true,

          imageUrl: true,
          isDefault: true,

          images: {
            select: {
              url: true,
            },

            orderBy: [
              { isPrimary: "desc" },
              { sortOrder: "asc" },
            ],
          },
        },

        orderBy: [
          { isDefault: "desc" },
          { sortOrder: "asc" },
          { name: "asc" },
        ],
      },
    },
  });

  if (!product) {
    notFound();
  }

  // Unpublished products remain administrator-only.

  if (
    product.status !== "PUBLISHED" &&
    !(await getAdminUser())
  ) {
    notFound();
  }

  const primaryImage =
    product.productImages.find(
      (image) => image.isPrimary,
    )?.url ||
    product.imageUrl ||
    product.productImages[0]?.url ||
    "";

  const productImages = Array.from(
    new Set(
      [
        primaryImage,
        ...product.productImages.map((image) => image.url),
        ...product.images,
      ].filter(Boolean),
    ),
  );

  const storefrontProduct: StorefrontProduct = {
    id: product.id,
    name: product.name,
    slug: product.slug,

    description: product.description,
    shortDescription: product.shortDescription,

    sku: product.sku,

    price: product.price,
    compareAtPrice: product.compareAtPrice,

    category:
      product.catalogueCategory?.name ??
      product.category
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (letter) =>
          letter.toUpperCase(),
        ),

    brand: product.brand?.isActive
      ? product.brand.name
      : null,

    imageUrl: primaryImage,
    images: productImages,

    stock: availableStock(
      product.stock,
      product.reservedStock,
    ),

    productType: product.productType,
    inventoryMode: product.inventoryMode,

    featured: product.featured,

    purchasable:
      product.status === "PUBLISHED",

    attributes: product.attributes,

    variants: product.variants.map((variant) => {
      const options = readVariantOptions(
        variant.options,
      );

      // Compatibility with existing variant columns.

      if (!options.Colour && variant.color) {
        options.Colour = variant.color;
      }

      if (!options.Size && variant.size) {
        options.Size = variant.size;
      }

      if (!options.Material && variant.material) {
        options.Material = variant.material;
      }

      if (
        !options["Pack size"] &&
        variant.packSize !== null
      ) {
        options["Pack size"] = String(
          variant.packSize,
        );
      }

      return {
        id: variant.id,
        name: variant.name,
        sku: variant.sku,

        price: variant.price,
        compareAtPrice: variant.compareAtPrice,

        stock: availableStock(
          variant.stock,
          variant.reservedStock,
        ),

        colorHex: variant.colorHex,

        imageUrl: variant.imageUrl,

        images: variant.images.map(
          (image) => image.url,
        ),

        isDefault: variant.isDefault,

        options,
      };
    }),
  };

  /*
   * Keep related products compatible with the legacy
   * ProductCard until its variant handling is upgraded.
   */

  const relatedProducts =
    await prisma.product.findMany({
      where: {
        ...(product.categoryId
          ? {
              categoryId: product.categoryId,
            }
          : {
              category: product.category,
            }),

        status: "PUBLISHED",

        productType: "SIMPLE",
        inventoryMode: "PRODUCT",

        id: {
          not: product.id,
        },
      },

      select: {
        id: true,
        name: true,
        slug: true,
        description: true,

        price: true,
        category: true,

        imageUrl: true,
        images: true,

        stock: true,
        reservedStock: true,

        featured: true,
      },

      orderBy: [
        { featured: "desc" },
        { createdAt: "desc" },
      ],

      take: 3,
    });

  return (
    <main className="min-h-screen bg-[#08111d] text-white">

      {/* BACK NAVIGATION */}

      <section className="border-b border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-5 py-5 sm:px-8 lg:px-10">

          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-sm text-white/45 transition-colors hover:text-white"
          >
            <ArrowLeft className="size-4" />
            Back to collection
          </Link>

        </div>
      </section>

      {/* PRODUCT DETAILS */}

      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10 lg:py-16">

        <ProductPurchasePanel
          key={product.id}
          product={storefrontProduct}
        />

      </section>

      {/* RELATED PRODUCTS */}

      {relatedProducts.length > 0 && (
        <section className="border-t border-white/[0.06]">

          <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-10 lg:py-20">

            <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

              <div>
                <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#03CEA4]/80">
                  More from the collection
                </p>

                <h2 className="mt-3 text-3xl font-medium tracking-tight text-white">
                  You may also like
                </h2>
              </div>

              <Link
                href="/shop"
                className="text-sm text-white/40 transition-colors hover:text-white"
              >
                View all products
              </Link>

            </div>

            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">

              {relatedProducts.map((item) => (
                <ProductCard
                  key={item.id}
                  product={{
                    ...item,
                    stock: availableStock(
                      item.stock,
                      item.reservedStock,
                    ),
                  }}
                />
              ))}

            </div>

          </div>
        </section>
      )}

    </main>
  );
}