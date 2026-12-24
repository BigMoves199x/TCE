"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import ProductAttributes from "../products/ProductAttributes";
import ProductVariants from "../products/ProductVariants";
import { clean, DIMENSIONS, kobo, whole, type AttributeDraft, type VariantDraft, type VariantOptions } from "@/lib/catalogue-variants";

type StoredVariant = Omit<VariantDraft,"price"|"compareAtPrice"|"costPrice"|"stock"|"lowStockAlert"|"weightInGrams"|"imageUrl"|"colorHex"|"barcode"|"options"> & {
  price:number; compareAtPrice:number|null; costPrice:number|null; stock:number; lowStockAlert:number;
  weightInGrams:number|null; imageUrl:string|null; colorHex:string|null; barcode:string|null;
  options:unknown; color:string|null; size:string|null; material:string|null; packSize:number|null;
};
type Product = {id:string;name:string;sku:string|null;slug:string;price:number;status:string;productType:string;
  revision:string;category:string;folder:string;canEditVariants:boolean;
  attributes:(Omit<AttributeDraft,"unit">&{unit:string|null})[];variants:StoredVariant[]};
const currency=(n:number|null)=>n===null?"":String(n/100);
function draft(v:StoredVariant):VariantDraft {
  const options:VariantOptions={};
  if(v.options&&typeof v.options==="object"&&!Array.isArray(v.options)){
    const data=v.options as Record<string,unknown>;
    for(const key of DIMENSIONS){const option=data[key];if(typeof option==="string")options[key]=option;}
  }
  if(!options.Colour&&v.color)options.Colour=v.color;
  if(!options.Size&&v.size)options.Size=v.size;
  if(!options.Material&&v.material)options.Material=v.material;
  if(!options["Pack size"]&&v.packSize)options["Pack size"]=String(v.packSize);
  return {id:v.id,name:v.name,sku:v.sku,barcode:v.barcode??"",price:currency(v.price),
    compareAtPrice:currency(v.compareAtPrice),costPrice:currency(v.costPrice),stock:String(v.stock),
    reservedStock:v.reservedStock,lowStockAlert:String(v.lowStockAlert),colorHex:v.colorHex??"",
    weightInGrams:v.weightInGrams===null?"":String(v.weightInGrams),imageUrl:v.imageUrl??"",options,
    status:v.status,isDefault:v.isDefault};
}
export default function CatalogueEditor({id}:{id:string}){
  const [product,setProduct]=useState<Product|null>(null);
  const [attributes,setAttributes]=useState<AttributeDraft[]>([]);
  const [variants,setVariants]=useState<VariantDraft[]>([]);
  const [variable,setVariable]=useState(false);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [uploadBusy,setUploadBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const endpoint=`/api/products/${encodeURIComponent(id)}/catalogue`;
  const load=useCallback(async()=>{
    setLoading(true);setError("");
    try{
      const res=await fetch(endpoint,{cache:"no-store"});
      const result=await res.json();
      if(!res.ok||!result.success)throw new Error(result.error||"Could not load product.");
      const p=result.product as Product;
      setProduct(p);setAttributes(p.attributes.map(a=>({name:a.name,value:a.value,unit:a.unit??"",isFilterable:a.isFilterable})));
      setVariants(p.variants.map(draft));setVariable(p.productType==="VARIABLE");
    }catch(e){setError(e instanceof Error?e.message:"Unable to load product.");}
    finally{setLoading(false);}
  },[endpoint]);
  useEffect(()=>{void load();},[load]);
  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!product||busy||uploadBusy||product.status==="ARCHIVED")return;
    setError("");setMessage("");
    try{
      const payloadAttributes=attributes.map(a=>({...a,name:clean(a.name),value:clean(a.value),unit:clean(a.unit)||null}));
      if(payloadAttributes.some(a=>!a.name||!a.value))throw new Error("Complete every specification name and value.");
      let payloadVariants: unknown[] | undefined;
      if(variable&&product.canEditVariants){
        if(!variants.length)throw new Error("Add at least one variant before saving.");
        payloadVariants=variants.map((v,index)=>{
          const name=clean(v.name),sku=clean(v.sku).toUpperCase(),price=kobo(v.price),stock=whole(v.stock),lowStockAlert=whole(v.lowStockAlert);
          const compareAtPrice=v.compareAtPrice.trim()?kobo(v.compareAtPrice):null;
          const costPrice=v.costPrice.trim()?kobo(v.costPrice,true):null;
          const weightInGrams=v.weightInGrams.trim()?whole(v.weightInGrams,1):null;
          const options=Object.fromEntries(DIMENSIONS.flatMap(d=>clean(v.options[d]??"")?[[d,clean(v.options[d]!)]]:[]));
          if(!name||!sku||price===null||stock===null||lowStockAlert===null||stock<v.reservedStock||!Object.keys(options).length||
            (v.compareAtPrice.trim()&&compareAtPrice===null)||(v.costPrice.trim()&&costPrice===null)||(v.weightInGrams.trim()&&weightInGrams===null))
            throw new Error(`Complete valid name, SKU, price, stock and options for variant ${index+1} (${v.name||"unnamed"}).`);
          return {id:v.id,name,sku,barcode:clean(v.barcode)||null,price,compareAtPrice,costPrice,stock,lowStockAlert,
            weightInGrams,colorHex:clean(v.colorHex)||null,imageUrl:v.imageUrl||null,options,status:v.status,isDefault:v.isDefault};
        });
      }
      setBusy(true);
      const res=await fetch(endpoint,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({revision:product.revision,attributes:payloadAttributes,...(payloadVariants?{variants:payloadVariants}:{})})});
      const result=await res.json();
      if(!res.ok||!result.success)throw new Error(result.error||"Save failed.");
      setMessage("Catalogue saved successfully.");await load();
    }catch(e){setError(e instanceof Error?e.message:"Save failed.");}
    finally{setBusy(false);}
  }
  return <main className="min-h-screen bg-[#F7F3EA] p-5 text-[#07111F] lg:p-10">
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href={`/admin/products/${id}/edit`} className="text-sm text-[#087F69]">← Product details</Link>
      <header><h1 className="mt-3 text-3xl font-semibold tracking-tight">Attributes & variants</h1>{product&&<p className="mt-2 text-sm text-[#07111F]/65">{product.name} · {product.status}</p>}</header>
      {error&&<div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {message&&<p role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{message}</p>}
      {loading?<p className="text-sm">Loading catalogue…</p>:!product?<button type="button" onClick={()=>void load()} className="rounded-lg border px-4 py-2">Retry</button>:
        <form onSubmit={save}><fieldset disabled={busy||product.status==="ARCHIVED"} className="space-y-5 min-w-0">
          <section className="space-y-4 rounded-2xl border border-[#07111F]/10 bg-white p-5 sm:p-7"><h2 className="text-lg font-semibold">Product specifications</h2><ProductAttributes value={attributes} onChange={setAttributes} category={product.category}/></section>
          <section className="space-y-4 rounded-2xl border border-[#07111F]/10 bg-white p-5 sm:p-7">
            <h2 className="text-lg font-semibold">Product type & variants</h2>
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Variant products remain drafts until variant-aware checkout is implemented. Existing simple products can only be converted from a new zero-stock draft without transaction history.</p>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={variable} disabled={uploadBusy||!product.canEditVariants||product.productType==="VARIABLE"} onChange={e=>setVariable(e.target.checked)}/> Use individual variant inventory</label>
            {!product.canEditVariants&&<p className="text-sm text-[#07111F]/65">Variant editing is locked for this product. Specifications can still be saved if it is not archived.</p>}
            {variable&&product.canEditVariants&&<ProductVariants value={variants} onChange={setVariants} prefix={product.sku||product.slug.toUpperCase()} basePrice={currency(product.price)} folder={product.folder} uploadBusy={uploadBusy} onUploadStateChange={setUploadBusy}/>}
            {variable&&!product.canEditVariants&&<ul className="divide-y">{variants.map(v=><li key={v.id} className="py-2 text-sm">{v.name} · {v.sku} · {v.stock} in stock</li>)}</ul>}
          </section>
          <button type="submit" disabled={busy||uploadBusy||product.status==="ARCHIVED"} className="w-full rounded-xl bg-[#07111F] px-6 py-3 text-sm font-semibold text-white disabled:opacity-50 sm:w-auto">{busy?"Saving…":uploadBusy?"Finish image upload":"Save catalogue"}</button>
        </fieldset></form>}
    </div>
  </main>;
}
