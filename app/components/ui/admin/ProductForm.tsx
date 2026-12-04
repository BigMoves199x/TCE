"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import ProductImageUpload from "../products/ProductImageUpload";
import {
  ArrowLeft,
  Loader2,
  PackagePlus,
  Save,
} from "lucide-react";
import { SHOP_CATEGORIES } from "@/lib/shop-categories";

export type ProductStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "ARCHIVED";

export type ProductFormProduct = {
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
  status: ProductStatus;
};

type ProductFormProps = {
  product?: ProductFormProduct;
};

type ProductFormState = {
  name: string;
  slug: string;
  description: string;
  price: string;
  category: string;
  stock: string;
  featured: boolean;
  status: ProductStatus;
  images: string[];
};

type FieldErrors = Record<string, string[] | undefined>;

export default function ProductForm({
  product,
}: ProductFormProps) {
  const router = useRouter();
  const isEditing = Boolean(product);

  const [form, setForm] = useState<ProductFormState>({
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    description: product?.description ?? "",
    price: product
      ? (product.price / 100).toString()
      : "",
    category: product?.category ?? "",
    stock: product?.stock.toString() ?? "0",
    featured: product?.featured ?? false,
    status: product?.status ?? "DRAFT",
    images: product?.images?.length
      ? product.images
      : product?.imageUrl ? [product.imageUrl] : [],
  });

  const [slugWasEdited, setSlugWasEdited] = useState(
    Boolean(product?.slug),
  );

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] = useState<string | null>(
    null,
  );

  const [fieldErrors, setFieldErrors] =
    useState<FieldErrors>({});

  const mainImage = form.images[0] ?? "";

  const submitLabel = useMemo(() => {
    if (isSubmitting) {
      return isEditing
        ? "Saving changes..."
        : "Creating product...";
    }

    return isEditing
      ? "Save changes"
      : "Create product";
  }, [isEditing, isSubmitting]);

  function updateField<K extends keyof ProductFormState>(
    field: K,
    value: ProductFormState[K],
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setFieldErrors((current) => ({
      ...current,
      [field]: undefined,
    }));
  }

  function handleNameChange(value: string) {
    setForm((current) => ({
      ...current,
      name: value,
      slug: slugWasEdited
        ? current.slug
        : createSlug(value),
    }));

    setFieldErrors((current) => ({
      ...current,
      name: undefined,
      slug: undefined,
    }));
  }

  function handleSlugChange(value: string) {
    setSlugWasEdited(true);
    updateField("slug", createSlug(value));
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (isSubmitting) return;

    setError(null);
    setFieldErrors({});

    const priceInNaira = Number(form.price);
    const priceInKobo = Math.round(priceInNaira * 100);
    const stock = Number(form.stock);
    const validationErrors: FieldErrors = {};

    if (!form.name.trim()) validationErrors.name = ["Enter a product name."];
    if (!form.slug.trim()) validationErrors.slug = ["Enter a valid product slug."];
    if (!form.description.trim()) validationErrors.description = ["Enter a product description."];
    if (!SHOP_CATEGORIES.some((category) => category.value === form.category)) {
      validationErrors.category = ["Select a valid product category."];
    }
    if (!Number.isSafeInteger(priceInKobo) || priceInKobo <= 0 || priceInKobo > 2147483647 || !/^\d+(?:\.\d{1,2})?$/.test(form.price.trim())) {
      validationErrors.price = ["Enter a valid positive price with up to two decimal places."];
    }
    if (!form.stock.trim() || !Number.isInteger(stock) || stock < 0 || stock > 2147483647) {
      validationErrors.stock = ["Enter a valid non-negative whole number."];
    }
    if (!form.images.length) validationErrors.images = ["Upload at least one product image."];

    if (Object.keys(validationErrors).length) {
      setFieldErrors(validationErrors);
      setError("Please review the highlighted product fields.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      description: form.description.trim(),

      // The form accepts naira, while the API stores kobo.
      price: priceInKobo,

      category: form.category.trim(),
      imageUrl: mainImage,
      images: form.images,
      stock,
      featured: form.featured,
      status: form.status,
    };

    setIsSubmitting(true);

    try {
      const endpoint = isEditing
        ? `/api/products/${product?.id}`
        : "/api/products";

      const response = await fetch(endpoint, {
        method: isEditing ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        setFieldErrors(result.fields ?? {});

        throw new Error(
          result.error ||
            "The product could not be saved.",
        );
      }

      router.push("/admin/products");
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "The product could not be saved.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6"
    >
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-400/20 bg-red-400/10 px-5 py-4 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <FormSection
            title="Product information"
            description="Enter the main details customers will see in the store."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                label="Product name"
                error={firstError(fieldErrors.name)}
              >
                <input
                  type="text"
                  value={form.name}
                  onChange={(event) =>
                    handleNameChange(event.target.value)
                  }
                  placeholder="Original abstract canvas"
                  className={inputClasses(
                    Boolean(fieldErrors.name),
                  )}
                />
              </FormField>

              <FormField
                label="Slug"
                hint="Used in the product page URL."
                error={firstError(fieldErrors.slug)}
              >
                <input
                  type="text"
                  value={form.slug}
                  onChange={(event) =>
                    handleSlugChange(event.target.value)
                  }
                  placeholder="original-abstract-canvas"
                  className={inputClasses(
                    Boolean(fieldErrors.slug),
                  )}
                />
              </FormField>
            </div>

            <FormField
              label="Description"
              error={firstError(fieldErrors.description)}
            >
              <textarea
                value={form.description}
                onChange={(event) =>
                  updateField(
                    "description",
                    event.target.value,
                  )
                }
                rows={9}
                placeholder={form.category === "SIP_AND_PAINT"
                  ? "Describe the design, collection, canvas dimensions and pack contents."
                  : "Describe the product, materials, size, style and important details."}
                className={`${inputClasses(
                  Boolean(fieldErrors.description),
                )} resize-y`}
              />
            </FormField>

            {form.category === "SIP_AND_PAINT" && (
              <div className="rounded-xl border border-[#03CEA4]/20 bg-[#03CEA4]/5 p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#03CEA4]">TCE / Painting Pack</p>
                <h3 className="mt-2 text-sm font-semibold">Painting pack specifications</h3>
                <p className="mt-3 text-xs leading-6 text-white/50">
                  Include the collection, canvas dimensions, design details and everything supplied with the pack.
                </p>
                <button
                  type="button"
                  disabled={Boolean(form.description.trim()) || isSubmitting}
                  onClick={() => updateField("description", [
                    "About this design:", "", "Collection:", "",
                    "Canvas size: 10 × 10 inches", "", "Canvas type: Pre-drawn canvas", "",
                    "Pack contents:", "- Pre-drawn canvas", "", "Additional information:",
                  ].join("\n"))}
                  className="mt-4 inline-flex min-h-10 items-center rounded-lg border border-[#03CEA4]/25 px-4 text-xs font-medium text-[#03CEA4] transition hover:bg-[#03CEA4]/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Use painting pack template
                </button>
              </div>
            )}
          </FormSection>

          <FormSection
            title="Pricing and inventory"
            description="Control the product price, category and available quantity."
          >
            <div className="grid gap-5 sm:grid-cols-3">
              <FormField
                label="Price"
                hint="Enter the amount in naira."
                error={firstError(fieldErrors.price)}
              >
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-white/45">
                    ₦
                  </span>

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.price}
                    onChange={(event) =>
                      updateField(
                        "price",
                        event.target.value,
                      )
                    }
                    placeholder="25000"
                    className={`${inputClasses(
                      Boolean(fieldErrors.price),
                    )} pl-9`}
                  />
                </div>
              </FormField>

              <FormField
                label="Stock"
                error={firstError(fieldErrors.stock)}
              >
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(event) =>
                    updateField(
                      "stock",
                      event.target.value,
                    )
                  }
                  className={inputClasses(
                    Boolean(fieldErrors.stock),
                  )}
                />
              </FormField>

              <FormField
                label="Category"
                error={firstError(fieldErrors.category)}
              >
                <select
                  value={form.category}
                  onChange={(event) =>
                    updateField(
                      "category",
                      event.target.value,
                    )
                  }
                  className={inputClasses(
                    Boolean(fieldErrors.category),
                  )}
                >
                  <option value="">
                    Select category
                  </option>

                  {form.category && !SHOP_CATEGORIES.some((category) => category.value === form.category) && (
                    <option value={form.category} disabled>{form.category} (legacy — select a new category)</option>
                  )}
                  {SHOP_CATEGORIES.map((category) => (
                    <option
                      key={category.value}
                      value={category.value}
                    >
                      {category.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
          </FormSection>

          <FormSection
            title="Product images"
            description="The first image will be used as the main product image."
          >
            <ProductImageUpload
              images={form.images}
              onChange={(images) =>
                updateField("images", images)
              }
              maxImages={5}
            />

            {fieldErrors.images && (
              <p className="mt-3 text-sm text-red-300">
                {firstError(fieldErrors.images)}
              </p>
            )}
          </FormSection>
        </div>

        <aside className="space-y-6">
          <FormSection
            title="Publishing"
            description="Choose the product’s visibility in your store."
          >
            <FormField
              label="Status"
              error={firstError(fieldErrors.status)}
            >
              <select
                value={form.status}
                onChange={(event) =>
                  updateField(
                    "status",
                    event.target
                      .value as ProductStatus,
                  )
                }
                className={inputClasses(
                  Boolean(fieldErrors.status),
                )}
              >
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">
                  Published
                </option>
                <option value="ARCHIVED">
                  Archived
                </option>
              </select>
            </FormField>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[0.025] p-4">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(event) =>
                  updateField(
                    "featured",
                    event.target.checked,
                  )
                }
                className="mt-0.5 size-4 accent-[#03CEA4]"
              />

              <span>
                <span className="block text-sm font-medium">
                  Featured product
                </span>

                <span className="mt-1 block text-xs leading-5 text-white/45">
                  Display this product in featured areas
                  of the storefront.
                </span>
              </span>
            </label>
          </FormSection>

          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5">
            <h2 className="text-base font-semibold">
              Save product
            </h2>

            <p className="mt-2 text-sm leading-6 text-white/50">
              Review the product details before saving.
              Published products can appear in the public
              store.
            </p>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#03CEA4] px-5 py-3 text-sm font-semibold text-[#07111f] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : isEditing ? (
                <Save className="size-4" />
              ) : (
                <PackagePlus className="size-4" />
              )}

              {submitLabel}
            </button>

            <Link
              href="/admin/products"
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-white/65 transition hover:bg-white/5 hover:text-white"
            >
              <ArrowLeft className="size-4" />
              Cancel
            </Link>
          </div>
        </aside>
      </section>
    </form>
  );
}

type FormSectionProps = {
  title: string;
  description?: string;
  children: React.ReactNode;
};

function FormSection({
  title,
  description,
  children,
}: FormSectionProps) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 sm:p-6">
      <div className="mb-5">
        <h2 className="text-lg font-semibold">
          {title}
        </h2>

        {description && (
          <p className="mt-1 text-sm leading-6 text-white/50">
            {description}
          </p>
        )}
      </div>

      <div className="space-y-5">{children}</div>
    </section>
  );
}

type FormFieldProps = {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
};

function FormField({
  label,
  hint,
  error,
  children,
}: FormFieldProps) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-white/80">
        {label}
      </span>

      {children}

      {error ? (
        <span className="mt-2 block text-sm text-red-300">
          {error}
        </span>
      ) : hint ? (
        <span className="mt-2 block text-xs leading-5 text-white/40">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

function inputClasses(hasError: boolean) {
  return [
    "min-h-11 w-full rounded-xl border bg-[#07111f] px-4 py-3 text-sm text-white outline-none transition",
    "placeholder:text-white/30 focus:border-[#03CEA4]",
    hasError
      ? "border-red-400/60"
      : "border-white/10",
  ].join(" ");
}

function firstError(
  errors: string[] | undefined,
) {
  return errors?.[0];
}

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}