"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Trash2, Layers } from "lucide-react";
import ProductImageUpload from "./ProductImageUpload";
import { blankVariant, combinations, DIMENSIONS, MAX_VARIANTS, optionKey, type Dimension, type VariantDraft } from "@/lib/catalogue-variants";

const control = "w-full min-h-10 rounded-lg border border-[#07111F]/15 bg-white px-3 py-2 text-sm text-[#07111F] outline-[#087F69]";
type Props = { value: VariantDraft[]; onChange: (next: VariantDraft[]) => void; prefix: string; basePrice: string; folder: string; uploadBusy: boolean; onUploadStateChange: (busy: boolean) => void };
export default function ProductVariants({ value, onChange, prefix, basePrice, folder, uploadBusy, onUploadStateChange }: Props) {
  const [axes,setAxes] = useState<Partial<Record<Dimension,string>>>({});
  const [error,setError] = useState("");
  const [open,setOpen] = useState<number|null>(null);
  const latest = useRef(value);
  useEffect(()=>{latest.current=value;},[value]);
  function update(index:number, patch:Partial<VariantDraft>) { const next=latest.current.map((row,i) => i===index ? {...row,...patch}:row); latest.current=next; onChange(next); }
  function generate() {
    setError("");
    try {
      const existing = new Set(value.map(row=>optionKey(row.options)));
      const next = combinations(axes).filter(options=>!existing.has(optionKey(options))).map(options=>blankVariant(options,prefix,basePrice));
      if (!next.length) throw new Error("Enter option values that do not already exist.");
      if (value.length+next.length>MAX_VARIANTS) throw new Error("Limit the product to 60 variants.");
      onChange([...value,...next]);
    } catch(e) {setError(e instanceof Error?e.message:"Could not generate variants.");}
  }
  function input(row:VariantDraft,index:number,key:"name"|"sku"|"barcode"|"price"|"compareAtPrice"|"costPrice"|"stock"|"lowStockAlert"|"colorHex"|"weightInGrams",label:string,placeholder="",required=false) {
    return <label className="space-y-1 text-xs font-medium">{label}<input className={control} required={required} value={row[key]} placeholder={placeholder} onChange={e=>update(index,{[key]:e.target.value})}/></label>;
  }
  return <div className="space-y-5">
    <div className="rounded-xl border border-[#07111F]/10 bg-[#F7F3EA] p-4">
      <h3 className="flex items-center gap-2 font-semibold"><Layers className="size-4"/> Generate combinations</h3>
      <p className="mt-1 text-xs text-[#07111F]/65">Enter comma-separated options, e.g. White, Ultramarine and 20 ml, 120 ml. Existing combinations are retained.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{DIMENSIONS.map(d=><label key={d} className="space-y-1 text-xs font-medium">{d}<input className={control} value={axes[d]??""} placeholder={d==="Colour"?"White, Blue":d==="Volume"?"20 ml, 120 ml":d==="Pack size"?"1, 5":""} onChange={e=>setAxes(old=>({...old,[d]:e.target.value}))}/></label>)}</div>
      <button type="button" disabled={uploadBusy||value.length>=MAX_VARIANTS} onClick={generate} className="mt-4 rounded-lg bg-[#07111F] px-4 py-2 text-sm text-white disabled:opacity-50">Generate variants</button>
      {error&&<p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
    <div className="flex items-center justify-between"><p className="text-sm">{value.length} / {MAX_VARIANTS} variants</p><button type="button" disabled={uploadBusy||value.length>=MAX_VARIANTS} onClick={()=>{onChange([...value,blankVariant({},prefix,basePrice)]);setOpen(value.length);}} className="inline-flex items-center gap-1 rounded-lg border border-[#07111F]/20 px-3 py-2 text-sm disabled:opacity-50"><Plus className="size-4"/> Add manually</button></div>
    {value.map((row,index)=><div key={row.id??`new-${index}`} className="rounded-xl border border-[#07111F]/15">
      <div className="flex flex-wrap items-center justify-between gap-2 p-3">
        <button type="button" disabled={uploadBusy} onClick={()=>setOpen(open===index?null:index)} className="text-left"><span className="block text-sm font-semibold">{row.name||"New variant"}</span><span className="text-xs text-[#07111F]/60">{row.sku||"SKU required"} · ₦{row.price||"—"} · {row.stock} total · {row.status}</span></button>
        <div className="flex items-center gap-2"><button type="button" disabled={uploadBusy} onClick={()=>setOpen(open===index?null:index)} className="rounded-lg border px-3 py-1.5 text-xs">{open===index?"Collapse":"Edit"}</button>{!row.id&&<button type="button" disabled={uploadBusy} aria-label="Remove unsaved variant" onClick={()=>{onChange(value.filter((_,i)=>i!==index));setOpen(null);}} className="p-2 text-red-700"><Trash2 className="size-4"/></button>}</div>
      </div>
      {/* The manager validates every row, including collapsed rows, before save. */}
      {open===index&&<div className="space-y-4 border-t border-[#07111F]/10 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {input(row,index,"name","Variant name","White / 120 ml")}
          {input(row,index,"sku","SKU","TCE-ACR-WHITE-120ML")}
          {DIMENSIONS.map(d=><label key={d} className="space-y-1 text-xs font-medium">{d}<input className={control} value={row.options[d]??""} onChange={e=>update(index,{options:{...row.options,[d]:e.target.value}})}/></label>)}
          {input(row,index,"colorHex","Colour hex (optional)","#FFFFFF")}
          {input(row,index,"barcode","Barcode")}
          {input(row,index,"price","Selling price (₦)")}
          {input(row,index,"compareAtPrice","Compare-at price (₦)")}
          {input(row,index,"costPrice","Cost price (₦) — private")}
          {input(row,index,"stock","Total stock")}
          {input(row,index,"lowStockAlert","Low stock threshold")}
          {input(row,index,"weightInGrams","Weight (grams)")}
          <label className="space-y-1 text-xs font-medium">Status<select className={control} value={row.status} onChange={e=>{const status=e.target.value as VariantDraft["status"];update(index,{status,isDefault:status==="ACTIVE"&&row.isDefault});}}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="ARCHIVED">Archived</option></select></label>
          <div className="self-end rounded-lg bg-[#F7F3EA] p-3 text-xs">Reserved: {row.reservedStock} · Available: {Math.max(0,Number(row.stock||0)-row.reservedStock)}</div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={row.status!=="ACTIVE"} checked={row.isDefault} onChange={e=>{const isDefault=e.target.checked;onChange(value.map((v,i)=>({...v,isDefault:i===index?isDefault:isDefault?false:v.isDefault})));}}/> Default variant</label>
        <div className="rounded-xl bg-[#07111F] p-4 text-white"><ProductImageUpload images={row.imageUrl?[row.imageUrl]:[]} onChange={images=>update(index,{imageUrl:images[0]??""})} maxImages={1} folder={folder} onUploadStateChange={onUploadStateChange}/></div>
      </div>}
    </div>)}
  </div>;
}
