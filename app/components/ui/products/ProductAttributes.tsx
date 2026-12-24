"use client";

import { Plus, Trash2 } from "lucide-react";
import { MAX_ATTRIBUTES, type AttributeDraft } from "@/lib/catalogue-variants";

const control = "w-full min-h-10 rounded-lg border border-[#07111F]/15 bg-white px-3 py-2 text-sm text-[#07111F] focus:outline-[#087F69]";
export default function ProductAttributes({ value, onChange, category }: { value: AttributeDraft[]; onChange: (next: AttributeDraft[]) => void; category: string }) {
  const kind = category.toLowerCase();
  const suggested = kind.includes("paint") ? ["Medium", "Finish", "Pigment", "Volume", "Lightfastness"] :
    kind.includes("brush") ? ["Bristle type", "Handle material", "Brush shape"] :
    kind.includes("canvas") ? ["Surface", "Dimensions", "Material", "Weight"] :
    ["Material", "Dimensions", "Colour", "Country of origin"];
  const add = (name = "") => { if (value.length < MAX_ATTRIBUTES) onChange([...value, { name, value: "", unit: "", isFilterable: true }]); };
  const update = (i: number, patch: Partial<AttributeDraft>) => onChange(value.map((row, index) => index === i ? { ...row, ...patch } : row));
  return <div className="space-y-4">
    <p className="text-sm text-[#07111F]/65">Specifications describe the product itself. Use variants for choices with their own price or inventory.</p>
    <div className="flex flex-wrap gap-2">{suggested.filter(name => !value.some(a => a.name.toLowerCase() === name.toLowerCase())).map(name => <button type="button" key={name} disabled={value.length >= MAX_ATTRIBUTES} onClick={() => add(name)} className="inline-flex items-center gap-1 rounded-full border border-[#087F69]/25 px-3 py-1.5 text-xs text-[#087F69] disabled:opacity-50"><Plus className="size-3"/>{name}</button>)}</div>
    {value.map((row, i) => <div key={i} className="grid gap-3 rounded-xl border border-[#07111F]/10 p-3 sm:grid-cols-[1fr_1fr_80px_auto]">
      <label className="space-y-1 text-xs font-medium">Name<input className={control} required maxLength={80} value={row.name} onChange={e => update(i,{name:e.target.value})} placeholder="Finish"/></label>
      <label className="space-y-1 text-xs font-medium">Value<input className={control} required maxLength={180} value={row.value} onChange={e => update(i,{value:e.target.value})} placeholder="Satin"/></label>
      <label className="space-y-1 text-xs font-medium">Unit<input className={control} maxLength={30} value={row.unit} onChange={e => update(i,{unit:e.target.value})} placeholder="ml"/></label>
      <button type="button" className="self-end p-2 text-red-700" aria-label={`Remove attribute ${i+1}`} onClick={() => onChange(value.filter((_,index) => index !== i))}><Trash2 className="size-4"/></button>
      <label className="flex items-center gap-2 text-xs sm:col-span-4"><input type="checkbox" checked={row.isFilterable} onChange={e => update(i,{isFilterable:e.target.checked})}/> Include in future storefront filters</label>
    </div>)}
    <button type="button" disabled={value.length >= MAX_ATTRIBUTES} onClick={() => add()} className="inline-flex items-center gap-2 rounded-lg border border-[#07111F]/20 px-4 py-2 text-sm disabled:opacity-50"><Plus className="size-4"/> Add specification</button>
  </div>;
}
