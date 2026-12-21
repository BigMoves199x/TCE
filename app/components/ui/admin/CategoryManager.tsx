"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { ChevronRight, Folder, FolderOpen, Pencil, Plus, Search, Trash2, X, Loader2 } from "lucide-react";

type Category = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  description: string | null;
  accent: string | null;
  sortOrder: number;
  isActive: boolean;
  featured: boolean;
  _count: { products: number; children: number };
};

type FormState = {
  name: string;
  parentId: string;
  description: string;
  accent: string;
  sortOrder: number;
  isActive: boolean;
  featured: boolean;
};

const emptyForm: FormState = {
  name: "", parentId: "", description: "", accent: "#087F69",
  sortOrder: 0, isActive: true, featured: false,
};

const fieldClass = "min-h-12 w-full rounded-xl border border-[#07111F]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#087F69] focus:ring-2 focus:ring-[#087F69]/10";

export default function CategoryManager({ initialCategories }: { initialCategories: Category[] }) {
  const [categories, setCategories] = useState(initialCategories);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const departments = categories.filter(category => !category.parentId);
  const assigned = categories.reduce((total, category) => total + category._count.products, 0);
  const query = search.trim().toLowerCase();
  const categoryMap = new Map(categories.map(category => [category.id, category]));

  const visibleIds = new Set<string>();

  if (query) {
    categories.filter(category => `${category.name} ${category.slug}`.toLowerCase().includes(query)).forEach(category => {
      let current: Category | undefined = category;

      while (current && !visibleIds.has(current.id)) {
        visibleIds.add(current.id);
        current = current.parentId ? categoryMap.get(current.parentId) : undefined;
      }
    });
  }

  const parentOptions = categories.filter(category => !category.parentId || !categoryMap.get(category.parentId)?.parentId);

  function toggle(id: string) {
    setExpanded(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  }

  function openCreate(parentId = "") {
    setEditing(null);
    setForm({ ...emptyForm, parentId });
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setForm({
      name: category.name,
      parentId: category.parentId ?? "",
      description: category.description ?? "",
      accent: category.accent ?? "#087F69",
      sortOrder: category.sortOrder,
      isActive: category.isActive,
      featured: category.featured,
    });
    setError("");
    setMessage("");
    setShowForm(true);
  }

  async function refreshCategories() {
    const response = await fetch("/api/categories", { cache: "no-store" });
    const data = await response.json();

    if (!response.ok || !data.success) throw new Error(data.error || "Unable to refresh categories.");

    setCategories(data.categories);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const payload = editing
        ? { name: form.name, description: form.description || null, accent: form.accent, sortOrder: form.sortOrder, isActive: form.isActive, featured: form.featured }
        : { name: form.name, parentId: form.parentId || null, accent: form.accent, isActive: form.isActive };

      const response = await fetch(editing ? `/api/categories/${editing.id}` : "/api/categories", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) throw new Error(data.error || "Unable to save category.");

      setShowForm(false);
      setMessage(editing ? "Category updated." : "Category created.");
      await refreshCategories();

    } catch (error) {
      setError(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteCategory(category: Category) {
    if (busy) return;
    if (!window.confirm(`Permanently delete "${category.name}"?`)) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/categories/${category.id}`, { method: "DELETE" });
      const data = await response.json();

      if (!response.ok || !data.success) throw new Error(data.error || "Unable to delete category.");

      if (editing?.id === category.id) setShowForm(false);

      setMessage("Category deleted.");
      await refreshCategories();

    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to delete category.");
    } finally {
      setBusy(false);
    }
  }

  function renderTree(parentId: string | null = null, depth = 0): ReactNode {
    return categories.filter(category => category.parentId === parentId && (!query || visibleIds.has(category.id))).map(category => {
      const hasChildren = category._count.children > 0;
      const isExpanded = Boolean(query) || expanded.includes(category.id);
      const canDelete = !hasChildren && category._count.products === 0;

      return (
        <div key={category.id}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#07111F]/[0.07] px-3 py-4 transition hover:bg-[#F7F3EA]/60 sm:px-5">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3" style={{ paddingLeft: depth * 14 }}>
              {hasChildren ? (
                <button type="button" aria-label={`${isExpanded ? "Collapse" : "Expand"} ${category.name}`} aria-expanded={isExpanded} disabled={Boolean(query)} onClick={() => toggle(category.id)} className="grid size-8 shrink-0 place-items-center rounded-lg hover:bg-black/5">
                  <ChevronRight className={`size-4 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                </button>
              ) : <span className="size-8 shrink-0" />}

              {isExpanded && hasChildren ? <FolderOpen className="size-5 shrink-0 text-[#087F69]" /> : <Folder className="size-5 shrink-0 text-[#087F69]" />}

              <div className="min-w-0">
                <p className={`break-words text-sm ${depth === 0 ? "font-semibold" : "font-medium"}`}>{category.name}</p>
                <p className="mt-1 text-xs text-[#07111F]/55">{category._count.products} products · {category._count.children} subcategories</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className={`mr-2 rounded-full px-2.5 py-1 text-[10px] font-medium ${category.isActive ? "bg-[#087F69]/10 text-[#087F69]" : "bg-black/5 text-[#07111F]/60"}`}>
                {category.isActive ? "Active" : "Inactive"}
              </span>

              {depth < 2 && (
                <button type="button" disabled={busy} onClick={() => openCreate(category.id)} aria-label={`Add category under ${category.name}`} className="grid size-9 place-items-center rounded-lg hover:bg-black/5">
                  <Plus className="size-4" />
                </button>
              )}

              <button type="button" disabled={busy} onClick={() => openEdit(category)} aria-label={`Edit ${category.name}`} className="grid size-9 place-items-center rounded-lg hover:bg-black/5">
                <Pencil className="size-4" />
              </button>

              <button type="button" disabled={busy || !canDelete} onClick={() => deleteCategory(category)} aria-label={`Delete ${category.name}`} className="grid size-9 place-items-center rounded-lg text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-25">
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>

          {hasChildren && isExpanded && renderTree(category.id, depth + 1)}
        </div>
      );
    });
  }

  return (
    <main className="min-h-screen bg-[#F7F3EA] px-4 py-8 text-[#07111F] sm:px-6 lg:px-10 lg:py-12">
      <div className="mx-auto max-w-[1400px]">

        <header className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Categories</h1>
            <p className="mt-3 text-sm leading-6 text-[#07111F]/65">Organize and manage your product catalogue.</p>
          </div>

          <button type="button" disabled={busy} onClick={() => openCreate()} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#07111F] px-5 text-sm font-medium text-white transition hover:bg-[#173247]">
            <Plus className="size-4" /> Add category
          </button>
        </header>

        <section className="mt-8 grid grid-cols-1 gap-3 min-[480px]:grid-cols-3">
          {[["Departments", departments.length], ["Catalogue entries", categories.length], ["Products assigned", assigned]].map(([label, value]) => (
            <article key={label} className="rounded-2xl border border-[#07111F]/10 bg-white p-5">
              <p className="text-xs font-medium text-[#07111F]/60">{label}</p>
              <p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p>
            </article>
          ))}
        </section>

        {message && <p role="status" className="mt-5 rounded-xl bg-[#087F69]/10 p-4 text-sm text-[#087F69]">{message}</p>}
        {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        {showForm && (
          <section className="mt-6 rounded-2xl border border-[#07111F]/10 bg-white p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-semibold">{editing ? "Edit category" : "Create category"}</h2>
              <button type="button" disabled={busy} onClick={() => setShowForm(false)} aria-label="Close form" className="grid size-10 place-items-center rounded-full hover:bg-black/5"><X className="size-5" /></button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <label className="block space-y-2 text-sm font-medium">
                Category name
                <input required minLength={2} maxLength={100} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} className={fieldClass} placeholder="Enter category name" />
              </label>

              <label className="block space-y-2 text-sm font-medium">
                Parent category
                <select disabled={Boolean(editing)} value={form.parentId} onChange={event => setForm({ ...form, parentId: event.target.value })} className={`${fieldClass} disabled:opacity-60`}>
                  <option value="">None — create department</option>
                  {parentOptions.map(category => <option key={category.id} value={category.id}>{category.parentId ? `${categoryMap.get(category.parentId)?.name} / ` : ""}{category.name}</option>)}
                </select>
              </label>

              <label className="block space-y-2 text-sm font-medium">
                Accent colour
                <div className="flex items-center gap-3">
                  <input type="color" aria-label="Accent colour" value={form.accent} onChange={event => setForm({ ...form, accent: event.target.value })} className="h-12 w-16 cursor-pointer rounded-lg border border-black/10 bg-white p-1" />
                  <span className="text-sm text-[#07111F]/65">{form.accent}</span>
                </div>
              </label>

              {editing && (
                <>
                  <label className="block space-y-2 text-sm font-medium">
                    Description
                    <textarea rows={3} maxLength={3000} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} className={fieldClass} />
                  </label>

                  <label className="block space-y-2 text-sm font-medium">
                    Display order
                    <input type="number" required min={0} max={100000} value={form.sortOrder} onChange={event => setForm({ ...form, sortOrder: Number(event.target.value) })} className={fieldClass} />
                  </label>
                </>
              )}

              <div className="flex flex-wrap gap-5 text-sm">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.isActive} onChange={event => setForm({ ...form, isActive: event.target.checked })} className="size-4 accent-[#087F69]" /> Active
                </label>

                {editing && <label className="flex items-center gap-2"><input type="checkbox" checked={form.featured} onChange={event => setForm({ ...form, featured: event.target.checked })} className="size-4 accent-[#087F69]" /> Featured</label>}
              </div>

              <button type="submit" disabled={busy} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#07111F] px-6 text-sm font-medium text-white disabled:opacity-60">
                {busy && <Loader2 className="size-4 animate-spin" />}
                {busy ? "Saving..." : "Save category"}
              </button>
            </form>
          </section>
        )}

        <section className="mt-8 overflow-hidden rounded-2xl border border-[#07111F]/10 bg-white">
          <div className="flex flex-wrap items-center gap-3 border-b border-[#07111F]/10 p-4 sm:p-5">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#07111F]/45" />
              <input type="search" aria-label="Search categories" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search categories..." className={`${fieldClass} pl-11`} />
            </div>

            <button type="button" disabled={Boolean(query)} onClick={() => setExpanded(expanded.length ? [] : categories.filter(category => category._count.children > 0).map(category => category.id))} className="min-h-12 rounded-xl border border-[#07111F]/10 px-4 text-xs font-medium hover:bg-black/5 disabled:opacity-40">
              {expanded.length ? "Collapse all" : "Expand all"}
            </button>
          </div>

          {query && visibleIds.size === 0 ? <p className="p-12 text-center text-sm text-[#07111F]/60">No matching categories found.</p> : renderTree()}
        </section>

      </div>
    </main>
  );
}