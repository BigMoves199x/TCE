import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { ProductError, productError } from "@/lib/product-admin";
import { productImageFolder, publicIdFromImageUrl } from "@/lib/product-images";
import { clean, DIMENSIONS, MAX_ATTRIBUTES, MAX_INT, MAX_VARIANTS, optionKey, whole, type VariantOptions } from "@/lib/catalogue-variants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{id:string}> };
const str = (max:number) => z.string().trim().min(1).max(max);
const integer = z.number().int().min(0).max(MAX_INT);
const optional = (max:number) => str(max).nullable();
const optionsSchema = z.object({
  Colour: str(80).optional(), Size: str(80).optional(), Volume: str(80).optional(),
  Material: str(80).optional(), "Pack size": str(80).optional(),
}).strict().refine(v=>Object.keys(v).length>0, "Each variant needs at least one option.");
const variantSchema = z.object({
  id: str(100).optional(), name:str(180), sku:str(100), barcode:optional(100),
  price:integer.positive(), compareAtPrice:integer.positive().nullable(), costPrice:integer.nullable(),
  stock:integer, lowStockAlert:integer, weightInGrams:integer.positive().nullable(),
  colorHex:z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable(), imageUrl:z.string().url().max(2048).nullable(),
  options:optionsSchema, status:z.enum(["ACTIVE","INACTIVE","ARCHIVED"]), isDefault:z.boolean(),
}).strict();
const schema = z.object({
  revision:z.string().min(1).max(50),
  attributes:z.array(z.object({name:str(80), value:str(180), unit:optional(30), isFilterable:z.boolean()}).strict()).max(MAX_ATTRIBUTES),
  variants:z.array(variantSchema).min(1).max(MAX_VARIANTS).optional(),
}).strict();
const selection = {
  id:true, name:true, sku:true, slug:true, status:true, price:true, stock:true, reservedStock:true,
  productType:true, inventoryMode:true, updatedAt:true,
  catalogueCategory:{include:{parent:{include:{parent:true}}}},
  attributes:{orderBy:{sortOrder:"asc" as const}},
  variants:{orderBy:{sortOrder:"asc" as const}},
  _count:{select:{orderItems:true,checkoutItems:true,inventoryMovements:true}},
} as const;

function canEditVariants(product: {
  status:string; productType:string; inventoryMode:string; stock:number; reservedStock:number;
  _count:{orderItems:number;checkoutItems:number;inventoryMovements:number};
  variants:{reservedStock:number}[];
}) {
  return product.status==="DRAFT" && product.stock===0 && product.reservedStock===0 &&
    product._count.orderItems===0 && product._count.checkoutItems===0 &&
    product.variants.every(v=>v.reservedStock===0) &&
    ((product.productType==="SIMPLE" && product.inventoryMode==="PRODUCT" && 
      product._count.inventoryMovements===0 && product.variants.length===0) ||
     (product.productType==="VARIABLE" && product.inventoryMode==="VARIANT"));
}
export async function GET(_request:Request,{params}:Context) {
  try {
    const admin=await requireAdmin(); if(!admin.authorized)return admin.response;
    const {id}=await params;
    const p=await prisma.product.findUnique({where:{id},select:selection});
    if(!p)throw new ProductError("Product not found.",404);
    const c=p.catalogueCategory;
    const folder=productImageFolder([c?.parent?.parent?.slug,c?.parent?.slug,c?.slug].filter((s):s is string=>Boolean(s)));
    return NextResponse.json({success:true,product:{
      id:p.id,name:p.name,sku:p.sku,slug:p.slug,status:p.status,price:p.price,
      productType:p.productType,revision:p.updatedAt.toISOString(),
      category:c?.name??"",folder,canEditVariants:canEditVariants(p),
      attributes:p.attributes,variants:p.variants,
    }},{headers:{"Cache-Control":"private, no-store"}});
  }catch(e){return productError(e,"Unable to load catalogue.");}
}
export async function PUT(request:Request,{params}:Context) {
  try {
    const admin=await requireAdmin();if(!admin.authorized)return admin.response;
    const {id}=await params;
    const parsed=schema.safeParse(await request.json());
    if(!parsed.success)return NextResponse.json({success:false,error:parsed.error.issues.map(i=>i.message).join(" · ")},{status:400});
    const {revision,attributes,variants}=parsed.data;
    const attrKeys=attributes.map(a=>JSON.stringify([clean(a.name).toLowerCase(),clean(a.value).toLowerCase()]));
    if(new Set(attrKeys).size!==attrKeys.length)throw new ProductError("Duplicate attribute names and values.");
    if(variants){
      if(new Set(variants.map(v=>v.sku.toUpperCase())).size!==variants.length)throw new ProductError("Each variant requires a unique SKU.");
      if(new Set(variants.map(v=>optionKey(v.options))).size!==variants.length)throw new ProductError("Duplicate variant combinations.");
      if(variants.filter(v=>v.isDefault).length>1)throw new ProductError("Choose only one default variant.");
      for(const v of variants){
        if(v.compareAtPrice!==null&&v.compareAtPrice<v.price)throw new ProductError(`${v.sku}: compare-at price is below selling price.`);
        if(v.isDefault&&v.status!=="ACTIVE")throw new ProductError("The default variant must be active.");
        if(v.status==="ARCHIVED"&&v.stock!==0)throw new ProductError(`${v.sku}: clear or transfer stock before archiving.`);
        if(v.options["Pack size"]&&whole(v.options["Pack size"],1)===null)throw new ProductError("Pack size must be a positive whole number.");
      }
    }
    await prisma.$transaction(async tx=>{
      const p=await tx.product.findUnique({where:{id},select:selection});
      if(!p)throw new ProductError("Product not found.",404);
      if(p.updatedAt.toISOString()!==revision)throw new ProductError("Product changed. Reload before saving.",409);
      if(p.status==="ARCHIVED")throw new ProductError("Archived products are read-only.",409);
      if(variants&&!canEditVariants(p))throw new ProductError("Variant changes require a draft with zero parent stock, no reservations, and no order or checkout history.",409);
      const claimed=await tx.product.updateMany({where:{id,updatedAt:p.updatedAt},data:{updatedAt:new Date(Math.max(Date.now(),p.updatedAt.getTime()+1)),...(variants?{productType:"VARIABLE",inventoryMode:"VARIANT",status:"DRAFT",featured:false}:{})}});
      if(claimed.count!==1)throw new ProductError("Product changed. Reload before saving.",409);
      await tx.productAttribute.deleteMany({where:{productId:id}});
      if(attributes.length)await tx.productAttribute.createMany({data:attributes.map((a,i)=>({...a,name:clean(a.name),value:clean(a.value),productId:id,sortOrder:i}))});
      if(!variants)return;
      const old=new Map(p.variants.map(v=>[v.id,v]));
      const ids=variants.flatMap(v=>v.id?[v.id]:[]);
      if(new Set(ids).size!==ids.length||ids.some(v=>!old.has(v))||p.variants.some(v=>!ids.includes(v.id)))throw new ProductError("Existing variants cannot be omitted or duplicated. Archive them instead.",409);
      for(const [index,v] of variants.entries()){
        const previous=v.id?old.get(v.id):undefined;
        if(v.stock<(previous?.reservedStock??0))throw new ProductError("Stock cannot fall below reservations.");
        if(v.imageUrl && publicIdFromImageUrl(v.imageUrl)===null && v.imageUrl!==previous?.imageUrl)throw new ProductError("Upload variant images to your Cloudinary account.");
        const {id:variantId, options,...fields}=v;
        const normalized:VariantOptions={};
        for(const d of DIMENSIONS){if(options[d])normalized[d]=clean(options[d]!);}
        // Preserve any existing custom option keys, if this product had external variant data.
        const previousOptions=previous?.options;
        const extraOptions=previousOptions&&typeof previousOptions==="object"&&!Array.isArray(previousOptions)
          ? Object.fromEntries(Object.entries(previousOptions).filter(([key])=>!DIMENSIONS.includes(key as typeof DIMENSIONS[number]))) : {};
        const data={...fields,options:{...extraOptions,...normalized},color:normalized.Colour??null,size:normalized.Size??null,
          material:normalized.Material??null,packSize:normalized["Pack size"]?Number(normalized["Pack size"]):null,sortOrder:index};
        const saved=variantId?await tx.productVariant.update({where:{id:variantId},data}):
          await tx.productVariant.create({data:{...data,productId:id}});
        const before=previous?.stock??0;
        if(before!==saved.stock)await tx.inventoryMovement.create({data:{productId:id,variantId:saved.id,type:"ADJUSTMENT",quantity:saved.stock-before,
          stockBefore:before,stockAfter:saved.stock,reservedBefore:previous?.reservedStock??0,reservedAfter:saved.reservedStock,
          reason:"Admin variant inventory",createdById:admin.user.id}});
        // Keep the chosen single image associated without deleting Cloudinary assets.
        // Other existing gallery images are retained; only primary association changes.
        if(saved.imageUrl!==previous?.imageUrl){
          await tx.productImage.updateMany({where:{productId:id,variantId:saved.id,isPrimary:true},data:{isPrimary:false}});
          if(saved.imageUrl){
            const image=await tx.productImage.findFirst({where:{productId:id,variantId:saved.id,url:saved.imageUrl}});
            if(image)await tx.productImage.update({where:{id:image.id},data:{isPrimary:true,sortOrder:0}});
            else await tx.productImage.create({data:{productId:id,variantId:saved.id,url:saved.imageUrl,publicId:publicIdFromImageUrl(saved.imageUrl),alt:saved.name,isPrimary:true,sortOrder:0}});
          }
        }
      }
    },{isolationLevel:"Serializable",timeout:60000});
    return NextResponse.json({success:true,message:"Catalogue saved."});
  }catch(e){return productError(e,"Unable to save catalogue.");}
}
