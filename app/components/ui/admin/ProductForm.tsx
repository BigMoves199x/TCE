"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Save,
  Package,
  ShieldCheck,
  Layers3,
} from "lucide-react";
import ProductImageUpload from "../products/ProductImageUpload";
import {
  productImageFolder,
  type ProductImageMetadata,
} from "@/lib/product-images";

export type ProductStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type ProductFormProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string | null;
  price: number;
  costPrice: number | null;
  compareAtPrice: number | null;
  category: string;
  categoryId: string | null;
  brandId: string | null;
  supplierId: string | null;
  imageUrl: string;
  images: string[];
  stock: number;
  reservedStock: number;
  featured: boolean;
  status: ProductStatus;
  sku: string | null;
  barcode: string | null;
  weightInGrams: number | null;
  tags: string[];
  metaTitle: string | null;
  metaDescription: string | null;
  productType: "SIMPLE" | "VARIABLE";
  inventoryMode: "PRODUCT" | "VARIANT";
};
type Choice = { id: string; name: string; isActive: boolean };
type Category = Choice & { slug: string; parentId: string | null };
type Options = {
  categories: Category[];
  brands: Choice[];
  suppliers: Choice[];
};
type FieldErrors = Record<string, string[] | undefined>;
type FormState = {
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  categoryId: string;
  brandId: string;
  supplierId: string;
  price: string;
  costPrice: string;
  compareAtPrice: string;
  stock: string;
  sku: string;
  barcode: string;
  weightInGrams: string;
  tags: string;
  metaTitle: string;
  metaDescription: string;
  images: string[];
  status: ProductStatus;
  featured: boolean;
};
const MAX = 2_147_483_647;
const control =
  "min-h-12 w-full rounded-xl border border-[#07111F]/15 bg-white px-3.5 py-3 text-sm text-[#07111F] outline-none transition placeholder:text-[#07111F]/40 focus:border-[#087F69] focus:ring-2 focus:ring-[#087F69]/10 disabled:opacity-60";
const naira = (n?: number | null) => (n == null ? "" : String(n / 100));
const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const format = (value: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(
    value / 100,
  );
function money(value: string, allowZero = false) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value.trim())) return null;
  const amount = Math.round(Number(value) * 100);
  return Number.isSafeInteger(amount) &&
    amount >= (allowZero ? 0 : 1) &&
    amount <= MAX
    ? amount
    : null;
}
function integer(value: string, minimum: number) {
  if (!/^\d+$/.test(value.trim())) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= minimum && n <= MAX ? n : null;
}
function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#07111F]/10 bg-white p-5 sm:p-7">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {description && (
        <p className="mt-1 text-sm leading-6 text-[#07111F]/60">
          {description}
        </p>
      )}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}
function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block min-w-0 space-y-2">
      <span className="block text-sm font-medium">{label}</span>
      {children}
      {error ? (
        <span className="block text-xs text-red-700">{error}</span>
      ) : hint ? (
        <span className="block text-xs leading-5 text-[#07111F]/60">
          {hint}
        </span>
      ) : null}
    </label>
  );
}
function Select({
  value,
  onChange,
  choices,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  choices: Choice[];
  placeholder: string;
}) {
  return (
    <select
      className={control}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{placeholder}</option>
      {choices
        .filter((item) => item.isActive || item.id === value)
        .map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
            {!item.isActive ? " (inactive)" : ""}
          </option>
        ))}
    </select>
  );
}

export default function ProductForm({
  product,
  options,
}: {
  product?: ProductFormProduct;
  options: Options;
}) {
  const router = useRouter();
  const editing = Boolean(product);
  const [slugEdited, setSlugEdited] = useState(editing);
  const [busy, setBusy] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [imageMetadata, setImageMetadata] = useState<
    Record<string, ProductImageMetadata>
  >({});
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [form, setForm] = useState<FormState>({
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    description: product?.description ?? "",
    shortDescription: product?.shortDescription ?? "",
    categoryId: product?.categoryId ?? "",
    brandId: product?.brandId ?? "",
    supplierId: product?.supplierId ?? "",
    price: naira(product?.price),
    costPrice: naira(product?.costPrice),
    compareAtPrice: naira(product?.compareAtPrice),
    stock: String(product?.stock ?? 0),
    sku: product?.sku ?? "",
    barcode: product?.barcode ?? "",
    weightInGrams:
      product?.weightInGrams == null ? "" : String(product.weightInGrams),
    tags: product?.tags.join(", ") ?? "",
    metaTitle: product?.metaTitle ?? "",
    metaDescription: product?.metaDescription ?? "",
    status: product?.status ?? "DRAFT",
    featured: product?.featured ?? false,
    images: product?.images.length
      ? product.images
      : product?.imageUrl
        ? [product.imageUrl]
        : [],
  });

  const byId = new Map(options.categories.map((item) => [item.id, item]));
  const lineage: Category[] = [];
  let current = byId.get(form.categoryId);
  while (current && lineage.length < 3) {
    lineage.unshift(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  const [department, category, subcategory] = lineage;
  const children = (parentId: string | null) =>
    options.categories.filter((item) => item.parentId === parentId);
  const sipPaint =
    lineage.some(
      (item) => item.name.toLowerCase().replace(/[^a-z]/g, "") === "sippaint",
    ) ||
    (!form.categoryId && product?.category === "SIP_AND_PAINT");
  const unsupported =
    product &&
    (product.productType !== "SIMPLE" || product.inventoryMode !== "PRODUCT");
  const reserved = product?.reservedStock ?? 0;
  const draftStock = integer(form.stock, 0);
  const fieldError = (key: string) => errors[key]?.[0];
  const pricePreview = money(form.price);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((old) => ({ ...old, [key]: value }));
    setErrors((old) => ({ ...old, [key]: undefined }));
  }
  function changeName(name: string) {
    setForm((old) => ({
      ...old,
      name,
      slug: slugEdited ? old.slug : slugify(name),
    }));
    setErrors((old) => ({ ...old, name: undefined, slug: undefined }));
  }
  function input(
    key: Exclude<keyof FormState, "images" | "featured" | "status">,
    placeholder = "",
    extra: Record<string, string | number> = {},
  ) {
    return (
      <input
        {...extra}
        className={control + (fieldError(key) ? " border-red-500" : "")}
        value={form[key]}
        onChange={(event) => update(key, event.target.value)}
        placeholder={placeholder}
      />
    );
  }
  function setCategory(id: string) {
    if (!uploadBusy) update("categoryId", id);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || uploadBusy || unsupported) return;
    setError("");
    setErrors({});
    const issues: FieldErrors = {};
    const price = money(form.price);
    const costPrice = form.costPrice.trim()
      ? money(form.costPrice, true)
      : null;
    const compareAtPrice = form.compareAtPrice.trim()
      ? money(form.compareAtPrice)
      : null;
    const stock = integer(form.stock, 0);
    const weightInGrams = form.weightInGrams.trim()
      ? integer(form.weightInGrams, 1)
      : null;
    const tags = [
      ...new Set(
        form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      ),
    ];
    if (form.name.trim().length < 2 || form.name.trim().length > 150)
      issues.name = ["Enter a name of 2–150 characters."];
    if (
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug) ||
      form.slug.length < 2 ||
      form.slug.length > 180
    )
      issues.slug = ["Enter a valid slug of 2–180 characters."];
    if (
      form.description.trim().length < 10 ||
      form.description.trim().length > 10000
    )
      issues.description = ["Enter a description of 10–10000 characters."];
    if (!form.categoryId) issues.categoryId = ["Select a catalogue category."];
    if (
      form.categoryId !== product?.categoryId &&
      lineage.some((item) => !item.isActive)
    )
      issues.categoryId = ["Choose an active category."];
    if (price === null)
      issues.price = [
        "Enter a valid positive naira amount with up to two decimal places.",
      ];
    if (form.costPrice.trim() && costPrice === null)
      issues.costPrice = ["Enter a valid non-negative naira amount."];
    if (
      form.compareAtPrice.trim() &&
      (compareAtPrice === null || (price !== null && compareAtPrice < price))
    )
      issues.compareAtPrice = [
        "Enter an amount equal to or higher than the selling price.",
      ];
    if (stock === null || stock < reserved)
      issues.stock = [
        "Stock must be a whole number, at least the reserved quantity.",
      ];
    if (form.weightInGrams.trim() && weightInGrams === null)
      issues.weightInGrams = ["Enter a positive whole number."];
    if (
      form.images.length < 1 ||
      form.images.length > 5 ||
      new Set(form.images).size !== form.images.length
    )
      issues.images = ["Upload one to five unique images."];
    if (tags.length > 30 || tags.some((tag) => tag.length > 60))
      issues.tags = ["Use at most 30 tags, each up to 60 characters."];
    if (Object.keys(issues).length) {
      setErrors(issues);
      setError("Please review the product fields.");
      window.scrollTo({ top: 0 });
      return;
    }
    const optional = (value: string) => value.trim() || null;
    const payload = {
      name: form.name.trim(),
      slug: form.slug,
      description: form.description.trim(),
      shortDescription: optional(form.shortDescription),
      categoryId: form.categoryId,
      brandId: form.brandId || null,
      supplierId: form.supplierId || null,
      price,
      costPrice,
      compareAtPrice,
      sku: optional(form.sku),
      barcode: optional(form.barcode),
      weightInGrams,
      tags,
      metaTitle: optional(form.metaTitle),
      metaDescription: optional(form.metaDescription),
      imageUrl: form.images[0],
      images: form.images,
      imageMetadata: form.images
        .map((url) => imageMetadata[url])
        .filter((item): item is ProductImageMetadata => Boolean(item)),
      featured: form.featured,
      status: form.status,
      ...(!product
        ? { stock }
        : stock !== product.stock
          ? { stock, expectedStock: product.stock }
          : {}),
    };
    setBusy(true);
    try {
      const response = await fetch(
        product ? `/api/products/${product.id}` : "/api/products",
        {
          method: product ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        setErrors(result.fields ?? {});
        throw new Error(result.error || "Unable to save product.");
      }
      router.push("/admin/products");
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to save product.",
      );
      window.scrollTo({ top: 0 });
    } finally {
      setBusy(false);
    }
  }

  if (unsupported && product) {
  return (
    <main className="min-h-screen bg-[#F7F3EA] p-6 text-[#07111F] sm:p-10">
      <div className="mx-auto max-w-3xl">

        <Link
          href="/admin/products"
          className="inline-flex items-center gap-2 text-sm"
        >
          <ArrowLeft className="size-4" />
          All products
        </Link>

        <div className="mt-8 rounded-2xl border border-[#07111F]/10 bg-white p-8">

          <div className="grid size-14 place-items-center rounded-xl bg-[#03CEA4]/15 text-[#087F69]">
            <Layers3 className="size-7" />
          </div>

          <h1 className="mt-5 text-3xl font-semibold">
            {product.name}
          </h1>

          <span className="mt-3 inline-flex rounded-full bg-[#03CEA4]/15 px-3 py-1 text-xs font-medium text-[#087F69]">
            Variable product
          </span>

          <p className="mt-5 text-sm leading-7 text-[#07111F]/60">
            This product uses variant-level inventory.
            Manage its available options, prices,
            attributes and stock quantities through
            the catalogue editor.
          </p>

          <Link
            href={`/admin/products/${product.id}/catalogue`}
            className="mt-6 inline-flex min-h-12 items-center gap-3 rounded-xl bg-[#07111F] px-6 text-sm font-medium text-white"
          >
            Open catalogue editor
            <ArrowRight className="size-4" />
          </Link>

        </div>
      </div>
    </main>
  );
}

  return (
    <main className="min-h-screen bg-[#F7F3EA] px-4 py-8 text-[#07111F] sm:px-6 lg:px-10 lg:py-12">
      <div className="mx-auto max-w-[1400px]">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-2 text-sm text-[#07111F]/65 hover:text-[#07111F]"
        >
          <ArrowLeft className="size-4" /> All products
        </Link>
        <header className="mb-8 mt-6 border-b border-[#07111F]/10 pb-6">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {editing ? "Edit product" : "Add product"}
          </h1>
          <p className="mt-2 text-sm text-[#07111F]/65">
            {editing
              ? product?.name
              : "Create a product for the TCE catalogue."}
          </p>
        </header>
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
            {Object.keys(errors).filter((key) => errors[key]?.length).length >
              0 && (
              <ul className="mt-2 list-disc pl-5">
                {Object.entries(errors)
                  .filter(([, messages]) => messages?.length)
                  .map(([key, messages]) => (
                    <li key={key}>{messages?.[0]}</li>
                  ))}
              </ul>
            )}
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <fieldset
            disabled={busy}
            className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_300px]"
          >
            <div className="min-w-0 space-y-6">
              <Section title="Product information">
                <Field label="Product name" error={fieldError("name")}>
                  <input
                    required
                    maxLength={150}
                    className={control}
                    value={form.name}
                    onChange={(e) => changeName(e.target.value)}
                    placeholder="Amsterdam Acrylic Paint"
                  />
                </Field>
                <Field
                  label="URL slug"
                  hint="Keep existing slugs when possible to preserve product links."
                  error={fieldError("slug")}
                >
                  <input
                    required
                    maxLength={180}
                    className={control}
                    value={form.slug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      update("slug", slugify(e.target.value));
                    }}
                  />
                </Field>
                <Field
                  label="Short description"
                  error={fieldError("shortDescription")}
                >
                  {input("shortDescription", "A brief summary", {
                    maxLength: 500,
                  })}
                </Field>
                <Field label="Description" error={fieldError("description")}>
                  <textarea
                    required
                    rows={6}
                    maxLength={10000}
                    value={form.description}
                    onChange={(e) => update("description", e.target.value)}
                    className={control}
                    placeholder="Materials, dimensions, features and pack contents."
                  />
                </Field>
                {sipPaint && (
                  <button
                    type="button"
                    disabled={Boolean(form.description.trim())}
                    onClick={() =>
                      update(
                        "description",
                        [
                          "About this design:",
                          "",
                          "Collection:",
                          "",
                          "Canvas dimensions:",
                          "",
                          "Canvas type: Pre-drawn canvas",
                          "",
                          "Pack contents:",
                          "- Pre-drawn canvas",
                          "",
                          "Additional information:",
                        ].join("\n"),
                      )
                    }
                    className="rounded-xl border border-[#087F69]/20 px-4 py-3 text-xs font-medium text-[#087F69] disabled:opacity-40"
                  >
                    Use painting pack template
                  </button>
                )}
              </Section>
              <Section
                title="Organization"
                description="Select the most specific applicable category."
              >
                {product && !product.categoryId && (
                  <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                    This product has no catalogue category yet. Assign one
                    before saving.
                  </p>
                )}
                <Field label="Department" error={fieldError("categoryId")}>
                  <Select
                    value={department?.id ?? ""}
                    onChange={setCategory}
                    choices={children(null)}
                    placeholder="Select department"
                  />
                </Field>
                {department && children(department.id).length > 0 && (
                  <Field label="Category">
                    <Select
                      value={category?.id ?? ""}
                      onChange={(id) => setCategory(id || department.id)}
                      choices={children(department.id)}
                      placeholder="Department level"
                    />
                  </Field>
                )}
                {category && children(category.id).length > 0 && (
                  <Field label="Subcategory">
                    <Select
                      value={subcategory?.id ?? ""}
                      onChange={(id) => setCategory(id || category.id)}
                      choices={children(category.id)}
                      placeholder="Category level"
                    />
                  </Field>
                )}
                <Field label="Brand" error={fieldError("brandId")}>
                  <Select
                    value={form.brandId}
                    onChange={(id) => update("brandId", id)}
                    choices={options.brands}
                    placeholder="No brand assigned"
                  />
                </Field>
                <Field
                  label="Supplier (private)"
                  error={fieldError("supplierId")}
                >
                  <Select
                    value={form.supplierId}
                    onChange={(id) => update("supplierId", id)}
                    choices={options.suppliers}
                    placeholder="No supplier assigned"
                  />
                </Field>
              </Section>
              <Section
                title="Product photography"
                description="Upload up to five images. The first image is your main product image."
              >
                {/* Existing uploader still uses the original dark theme. */}
                <div className="rounded-xl bg-[#07111F] p-4 text-white sm:p-5">
                  <ProductImageUpload
                    images={form.images}
                    onChange={(images) => update("images", images)}
                    maxImages={5}
                    folder={productImageFolder(
                      lineage.map((item) => item.slug),
                    )}
                    disabled={busy || !form.categoryId}
                    onUploadStateChange={setUploadBusy}
                    onMetadata={(metadata) =>
                      setImageMetadata((old) => ({
                        ...old,
                        [metadata.url]: metadata,
                      }))
                    }
                  />
                </div>
                {fieldError("images") && (
                  <p className="text-sm text-red-700">{fieldError("images")}</p>
                )}
              </Section>
              <Section
                title="Pricing"
                description="Enter amounts in naira. The database stores integer kobo."
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Selling price (₦)" error={fieldError("price")}>
                    {input("price", "16000", { inputMode: "decimal" })}
                  </Field>
                  <Field
                    label="Cost price (₦) — private"
                    error={fieldError("costPrice")}
                  >
                    {input("costPrice", "Optional", { inputMode: "decimal" })}
                  </Field>
                  <Field
                    label="Compare-at price (₦)"
                    error={fieldError("compareAtPrice")}
                  >
                    {input("compareAtPrice", "Optional", {
                      inputMode: "decimal",
                    })}
                  </Field>
                  {pricePreview !== null && (
                    <div className="self-end rounded-xl bg-[#F7F3EA] p-3 text-sm">
                      <span className="block text-xs text-[#07111F]/60">
                        Selling price
                      </span>
                      <strong className="mt-1 block">
                        {format(pricePreview)}
                      </strong>
                    </div>
                  )}
                </div>
              </Section>
              <Section
                title="Inventory"
                description="Stock is the total on hand, including reserved units."
              >
                <div className="rounded-xl border border-[#07111F]/10 bg-[#F7F3EA] p-5">
  <div className="flex items-center gap-3">
    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#03CEA4]/15 text-[#087F69]">
      <Package className="size-5" />
    </span>

    <div>
      <p className="text-sm font-semibold">
        Simple product
      </p>

      <p className="mt-1 text-xs text-[#07111F]/60">
        Product-level inventory
      </p>
    </div>
  </div>

  <div className="mt-5 border-t border-[#07111F]/10 pt-5">
    <div className="flex items-start gap-3">
      <Layers3 className="mt-0.5 size-5 shrink-0 text-[#087F69]" />

      <div>
        <h3 className="text-sm font-semibold">
          Product variants
        </h3>

        <p className="mt-2 text-xs leading-6 text-[#07111F]/65">
          Configure different colours, sizes, volumes,
          materials and pack sizes with individual
          pricing, SKUs and stock quantities.
        </p>
      </div>
    </div>

    {product ? (
      <Link
        href={`/admin/products/${product.id}/catalogue`}
        className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#07111F] px-4 text-sm font-medium text-white transition hover:bg-[#183447]"
      >
        Manage variants and attributes
        <ArrowRight className="size-4" />
      </Link>
    ) : (
      <p className="mt-4 rounded-lg bg-white p-3 text-xs leading-6 text-[#07111F]/65">
        Save this product as a draft first to configure
        its variants and attributes.
      </p>
    )}
  </div>
</div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="SKU" error={fieldError("sku")}>
                    {input("sku", "TCE-ACR-001", { maxLength: 100 })}
                  </Field>
                  <Field label="Barcode" error={fieldError("barcode")}>
                    {input("barcode", "Optional", { maxLength: 100 })}
                  </Field>
                  <Field label="Total stock" error={fieldError("stock")}>
                    {input("stock", "0", { inputMode: "numeric" })}
                  </Field>
                  <div className="self-end rounded-xl bg-[#F7F3EA] p-3 text-sm">
                    <p>
                      Reserved: <strong>{reserved}</strong>
                    </p>
                    <p className="mt-1">
                      Available after saving:{" "}
                      <strong>
                        {draftStock === null
                          ? "—"
                          : Math.max(0, draftStock - reserved)}
                      </strong>
                    </p>
                  </div>
                </div>
                <Field
                  label="Weight (grams)"
                  error={fieldError("weightInGrams")}
                >
                  {input("weightInGrams", "Optional", { inputMode: "numeric" })}
                </Field>
              </Section>
              <Section title="Search and discoverability">
                <Field
                  label="Tags"
                  hint="Separate tags with commas."
                  error={fieldError("tags")}
                >
                  {input("tags", "acrylic, painting, art supplies")}
                </Field>
                <Field label="SEO title" error={fieldError("metaTitle")}>
                  {input("metaTitle", "Optional", { maxLength: 160 })}
                </Field>
                <Field
                  label="SEO description"
                  error={fieldError("metaDescription")}
                >
                  <textarea
                    rows={3}
                    maxLength={500}
                    className={control}
                    value={form.metaDescription}
                    onChange={(e) => update("metaDescription", e.target.value)}
                  />
                </Field>
              </Section>
            </div>
            <aside className="min-w-0 space-y-5 xl:sticky xl:top-6 xl:self-start">
              <Section title="Publishing">
                <Field label="Status" error={fieldError("status")}>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      update("status", e.target.value as ProductStatus)
                    }
                    className={control}
                  >
                    <option value="DRAFT">Draft</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </Field>
                <label className="flex items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 accent-[#087F69]"
                    checked={form.featured}
                    onChange={(e) => update("featured", e.target.checked)}
                  />{" "}
                  <span>
                    Featured product
                    <span className="mt-1 block text-xs text-[#07111F]/60">
                      Eligible for featured storefront sections.
                    </span>
                  </span>
                </label>
                <button
                  type="submit"
                  disabled={busy || uploadBusy}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#07111F] px-4 text-sm font-medium text-white hover:bg-[#183447] disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Save className="size-4" />
                  )}
                  {busy
                    ? "Saving..."
                    : uploadBusy
                      ? "Finish image upload"
                      : editing
                        ? "Save changes"
                        : "Create product"}
                </button>
                <Link
                  href="/admin/products"
                  className="flex min-h-11 items-center justify-center rounded-xl border border-[#07111F]/15 text-sm"
                >
                  Cancel
                </Link>
              </Section>
              <div className="flex items-start gap-3 rounded-xl border border-[#07111F]/10 p-4 text-xs leading-5 text-[#07111F]/65">
                <ShieldCheck className="size-5 shrink-0 text-[#087F69]" />
                <p>
                  Cost price and supplier information are internal. Stock
                  reservations cannot be overwritten from this form.
                </p>
              </div>
            </aside>
          </fieldset>
        </form>
      </div>
    </main>
  );
}
