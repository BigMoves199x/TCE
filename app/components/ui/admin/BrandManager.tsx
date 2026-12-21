"use client";

import { useState, type FormEvent } from "react";
import { Plus, Search, Pencil, X, Loader2, Tag, Globe, Star, ArrowUpRight } from "lucide-react";

type Brand = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  website: string | null;
  country: string | null;
  isActive: boolean;
  featured: boolean;
  _count: { products: number };
};

const emptyForm = {
  name: "", description: "", logoUrl: "", website: "", country: "",
  isActive: true, featured: false,
};

const inputClass = "min-h-12 w-full rounded-xl border border-[#07111F]/15 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-[#07111F]/35 focus:border-[#087F69] focus:ring-2 focus:ring-[#087F69]/10";

export default function BrandManager({ initialBrands }: { initialBrands: Brand[] }) {
  const [brands, setBrands] = useState(initialBrands);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [editing, setEditing] = useState<Brand | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const query = search.trim().toLowerCase();

  const filteredBrands = brands.filter(brand => {
    const matchesSearch = `${brand.name} ${brand.country ?? ""} ${brand.slug}`.toLowerCase().includes(query);
    const matchesFilter = filter === "ALL" || (filter === "ACTIVE" && brand.isActive) || (filter === "INACTIVE" && !brand.isActive) || (filter === "FEATURED" && brand.featured);
    return matchesSearch && matchesFilter;
  });

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setMessage("");
    setShowForm(true);
    window.scrollTo({ top: 0 });
  }

  function openEdit(brand: Brand) {
    setEditing(brand);
    setForm({
      name: brand.name,
      description: brand.description ?? "",
      logoUrl: brand.logoUrl ?? "",
      website: brand.website ?? "",
      country: brand.country ?? "",
      isActive: brand.isActive,
      featured: brand.featured,
    });

    setError("");
    setMessage("");
    setShowForm(true);
    window.scrollTo({ top: 0 });
  }

  async function refreshBrands() {
    const response = await fetch("/api/brands", { cache: "no-store" });
    const data = await response.json();

    if (!response.ok || !data.success) throw new Error(data.error || "Unable to refresh brands.");

    setBrands(data.brands);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        ...form,
        description: form.description.trim() || null,
        logoUrl: form.logoUrl.trim() || null,
        website: form.website.trim() || null,
        country: form.country.trim() || null,
      };

      const response = await fetch(editing ? `/api/brands/${editing.id}` : "/api/brands", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) throw new Error(data.error || "Unable to save brand.");

      setShowForm(false);
      setMessage(editing ? "Brand updated successfully." : "Brand created successfully.");
      await refreshBrands();

    } catch (error) {
      setError(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleStatus(brand: Brand) {
    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/brands/${brand.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !brand.isActive }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) throw new Error(data.error || "Unable to update brand.");

      setMessage(brand.isActive ? "Brand deactivated." : "Brand activated.");
      await refreshBrands();

    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to update brand.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F7F3EA] px-4 py-8 text-[#07111F] sm:px-6 lg:px-10 lg:py-12">
      <div className="mx-auto max-w-[1400px]">

        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Brands</h1>
            <p className="mt-3 text-sm leading-6 text-[#07111F]/65">Manage manufacturers and product brands.</p>
          </div>

          <button type="button" disabled={busy} onClick={openCreate} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#07111F] px-5 text-sm font-medium text-white transition hover:bg-[#173247] disabled:opacity-50">
            <Plus className="size-4" /> Add brand
          </button>
        </header>

        {/* Summary */}
        <section className="mt-8 grid gap-3 min-[480px]:grid-cols-3">
          {[
            ["Total brands", brands.length],
            ["Active brands", brands.filter(brand => brand.isActive).length],
            ["Featured brands", brands.filter(brand => brand.featured).length],
          ].map(([label, value]) => (
            <article key={label} className="rounded-2xl border border-[#07111F]/10 bg-white p-5">
              <p className="text-xs font-medium text-[#07111F]/60">{label}</p>
              <p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p>
            </article>
          ))}
        </section>

        {message && <p role="status" className="mt-5 rounded-xl bg-[#087F69]/10 p-4 text-sm text-[#087F69]">{message}</p>}
        {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        {/* Brand form */}
        {showForm && (
          <section className="mt-6 rounded-2xl border border-[#07111F]/10 bg-white p-5 sm:p-7">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold">{editing ? "Edit brand" : "Create brand"}</h2>

              <button type="button" disabled={busy} onClick={() => setShowForm(false)} aria-label="Close form" className="grid size-10 place-items-center rounded-full hover:bg-black/5">
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <label className="block space-y-2 text-sm font-medium">
                  Brand name
                  <input required minLength={2} maxLength={150} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} className={inputClass} placeholder="e.g. Amsterdam" />
                </label>

                <label className="block space-y-2 text-sm font-medium">
                  Country of origin
                  <input maxLength={100} value={form.country} onChange={event => setForm({ ...form, country: event.target.value })} className={inputClass} placeholder="Enter country" />
                </label>

                <label className="block space-y-2 text-sm font-medium">
                  Website
                  <input type="url" value={form.website} onChange={event => setForm({ ...form, website: event.target.value })} className={inputClass} placeholder="https://example.com" />
                </label>

                <label className="block space-y-2 text-sm font-medium">
                  Logo URL
                  <input type="url" value={form.logoUrl} onChange={event => setForm({ ...form, logoUrl: event.target.value })} className={inputClass} placeholder="https://..." />
                </label>
              </div>

              <label className="block space-y-2 text-sm font-medium">
                Brand description
                <textarea rows={4} maxLength={3000} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} className={inputClass} placeholder="Briefly describe the brand and its products." />
              </label>

              <div className="flex flex-wrap gap-6 text-sm">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.isActive} onChange={event => setForm({ ...form, isActive: event.target.checked })} className="size-4 accent-[#087F69]" /> Active brand
                </label>

                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.featured} onChange={event => setForm({ ...form, featured: event.target.checked })} className="size-4 accent-[#087F69]" /> Featured brand
                </label>
              </div>

              <button type="submit" disabled={busy} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#07111F] px-6 text-sm font-medium text-white disabled:opacity-50">
                {busy && <Loader2 className="size-4 animate-spin" />}
                {busy ? "Saving..." : "Save brand"}
              </button>
            </form>
          </section>
        )}

        {/* Search and filters */}
        <section className="mt-8">
          <div className="flex flex-wrap gap-3 rounded-2xl border border-[#07111F]/10 bg-white p-4">
            <div className="relative min-w-[160px] flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#07111F]/45" />

              <input type="search" aria-label="Search brands" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search brands..." className={`${inputClass} pl-11`} />
            </div>

            <select aria-label="Filter brands" value={filter} onChange={event => setFilter(event.target.value)} className={`${inputClass} w-full sm:w-auto`}>
              <option value="ALL">All brands</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="FEATURED">Featured</option>
            </select>
          </div>

          {/* Brand collection */}
          {filteredBrands.length > 0 ? (
            <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {filteredBrands.map(brand => (
                <article key={brand.id} className="rounded-2xl border border-[#07111F]/10 bg-white p-5 transition hover:border-[#087F69]/25">

                  <div className="flex items-start justify-between gap-4">
                    <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-[#F7F3EA] text-xl font-semibold text-[#07111F]">
                      {brand.name.trim().charAt(0).toUpperCase()}
                    </div>

                    <div className="flex items-center gap-2">
                      {brand.featured && <span title="Featured brand" className="grid size-9 place-items-center rounded-full bg-[#EAC435]/20 text-[#796300]"><Star className="size-4" /></span>}

                      <button type="button" disabled={busy} onClick={() => openEdit(brand)} aria-label={`Edit ${brand.name}`} className="grid size-9 place-items-center rounded-full border border-black/10 transition hover:bg-black/5">
                        <Pencil className="size-4" />
                      </button>
                    </div>
                  </div>

                  <h2 className="mt-5 break-words text-xl font-semibold tracking-tight">{brand.name}</h2>

                  {brand.country && <p className="mt-2 flex items-center gap-2 text-xs text-[#07111F]/60"><Globe className="size-3.5" /> {brand.country}</p>}

                  <p className="mt-4 min-h-12 line-clamp-2 text-sm leading-6 text-[#07111F]/65">{brand.description || "No brand description provided."}</p>

                  {brand.website && (
                    <a href={brand.website} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#087F69] hover:underline">
                      Visit website <ArrowUpRight className="size-3.5" />
                    </a>
                  )}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#07111F]/10 pt-5">
                    <p className="text-xs font-medium text-[#07111F]/65">{brand._count.products} {brand._count.products === 1 ? "product" : "products"}</p>

                    <button type="button" role="switch" aria-checked={brand.isActive} aria-label={`${brand.name} active status`} disabled={busy || showForm} onClick={() => toggleStatus(brand)} className="flex items-center gap-2 rounded-full border border-[#07111F]/10 px-3 py-2 text-xs font-medium disabled:opacity-50">
                      <span className={`size-2 rounded-full ${brand.isActive ? "bg-[#087F69]" : "bg-gray-400"}`} />
                      {brand.isActive ? "Active" : "Inactive"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-[#07111F]/15 bg-white px-6 py-16 text-center">
              <Tag className="mx-auto size-9 text-[#07111F]/35" strokeWidth={1.5} />
              <h2 className="mt-5 text-xl font-semibold">{brands.length ? "No matching brands" : "Create your first brand"}</h2>
              <p className="mt-3 text-sm text-[#07111F]/60">{brands.length ? "Try changing your search or filters." : "Add manufacturers and brands to organize your products."}</p>

              {!brands.length && (
                <button onClick={openCreate} disabled={busy} className="mt-6 rounded-xl bg-[#07111F] px-5 py-3 text-sm font-medium text-white">Add brand</button>
              )}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}