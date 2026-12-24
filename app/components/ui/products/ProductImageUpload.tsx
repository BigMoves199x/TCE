"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { CldUploadWidget } from "next-cloudinary";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { PRODUCT_IMAGE_ROOT, productPreviewUrl, publicIdFromImageUrl, type ProductImageMetadata } from "@/lib/product-images";

type Props = {
  images: string[];
  onChange: (images: string[]) => void;
  maxImages?: number;
  folder?: string;
  disabled?: boolean;
  onMetadata?: (metadata: ProductImageMetadata) => void;
  onUploadStateChange?: (busy: boolean) => void;
};
type UploadInfo = {
  secure_url?: string;
  public_id?: string;
  width?: number;
  height?: number;
};

function Preview({ url, index }: { url: string; index: number }) {
  const [original, setOriginal] = useState(false);
  const [failed, setFailed] = useState(false);
  if (failed) return (
    <div className="absolute inset-0 grid place-items-center p-3 text-center text-xs text-[#07111F]/60">
      <div><p>Preview unavailable.</p><button type="button" className="mt-2 underline" onClick={() => { setOriginal(false); setFailed(false); }}>Retry preview</button></div>
    </div>
  );
  return (
    <Image
      src={original ? url : productPreviewUrl(url)}
      alt={`Product image ${index + 1}`}
      fill
      unoptimized
      sizes="(max-width: 640px) 50vw, 250px"
      className="object-contain"
      onError={() => original || productPreviewUrl(url) === url ? setFailed(true) : setOriginal(true)}
    />
  );
}

export default function ProductImageUpload({
  images, onChange, maxImages = 5, folder = PRODUCT_IMAGE_ROOT,
  disabled = false, onMetadata, onUploadStateChange,
}: Props) {
  const imagesRef = useRef(images);
  const failed = useRef(false);
  const openRef = useRef(false);
  const queueActive = useRef(false);
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const remaining = Math.max(0, maxImages - images.length);
  const locked = disabled || widgetOpen || uploading;

  useEffect(() => { imagesRef.current = images; }, [images]);

  function update(next: string[]) {
    imagesRef.current = next;
    onChange(next);
  }
  function reportBusy() {
    onUploadStateChange?.(openRef.current || queueActive.current);
  }
  function add(info: UploadInfo) {
    const url = info.secure_url;
    if (!url || !publicIdFromImageUrl(url) || publicIdFromImageUrl(url) !== info.public_id) {
      failed.current = true;
      setError("Cloudinary did not return a valid product image URL.");
      return;
    }
    if (imagesRef.current.includes(url)) return;
    if (imagesRef.current.length >= maxImages) {
      failed.current = true;
      setError(`You can only add ${maxImages} images.`);
      return;
    }
    if (info.public_id && typeof info.width === "number" && typeof info.height === "number" &&
        Number.isSafeInteger(info.width) && Number.isSafeInteger(info.height) &&
        info.width > 0 && info.height > 0) {
      onMetadata?.({ url, publicId: info.public_id, width: info.width, height: info.height });
    }
    update([...imagesRef.current, url]);
    setMessage("Image uploaded. Save the product to keep it in the gallery.");
  }
  function move(index: number, destination: number) {
    if (locked || destination < 0 || destination >= imagesRef.current.length) return;
    const next = [...imagesRef.current];
    const [item] = next.splice(index, 1);
    next.splice(destination, 0, item);
    update(next);
    setMessage("Image order updated.");
    setError("");
  }
  function remove(url: string) {
    if (locked) return;
    update(imagesRef.current.filter(item => item !== url));
    setError("");
    setMessage("Removed from gallery. The original cloud asset has been retained.");
  }
  const action = "grid size-9 place-items-center rounded-lg text-white/75 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-[#03CEA4] disabled:opacity-25";

  return (
    <div className="space-y-4">
      <header className="flex items-start justify-between gap-3">
        <div><h3 className="text-sm font-semibold text-white">Product images</h3><p className="mt-1 text-xs text-white/60">First image is the storefront cover.</p></div>
        <span className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/70">{images.length}/{maxImages}</span>
      </header>
      <p className="break-all text-xs text-white/50">Upload folder: {folder}</p>
      {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-xs text-red-200"><AlertCircle className="size-4 shrink-0"/>{error}</div>}
      {message && !error && <div role="status" className="flex items-start gap-2 rounded-xl border border-[#03CEA4]/20 bg-[#03CEA4]/10 p-3 text-xs text-[#77f5dc]"><CheckCircle2 className="size-4 shrink-0"/>{message}</div>}
      <CldUploadWidget
        key={folder}
        signatureEndpoint="/api/cloudinary/sign"
        options={{
          folder,
          multiple: true,
          maxFiles: Math.max(1, remaining),
          resourceType: "image",
          sources: ["local", "camera"],
          clientAllowedFormats: ["jpg", "jpeg", "png", "webp"],
          maxFileSize: 10_000_000,
          showAdvancedOptions: false,
          cropping: false,
        }}
        onQueuesStart={() => {
          failed.current = false;
          queueActive.current = true; setUploading(true); reportBusy();
          setError(""); setMessage("");
        }}
        onSuccess={result => {
          if (!result.info || typeof result.info === "string") {
            failed.current = true; setError("Missing Cloudinary upload information."); return;
          }
          add(result.info as UploadInfo);
        }}
        onError={cause => {
          console.error("[CLOUDINARY_UPLOAD_ERROR]", cause);
          failed.current = true;
          setError("Upload failed. Check the file, connection and server log, then retry.");
        }}
        onQueuesEnd={(_, { widget }) => {
          queueActive.current = false; setUploading(false); reportBusy();
          if (!failed.current) widget.close();
        }}
        onBatchCancelled={() => {
          queueActive.current = false; setUploading(false); reportBusy();
          setMessage("Upload cancelled. Completed images are retained.");
        }}
        onClose={() => {
          openRef.current = false;
          setWidgetOpen(false);
          // A closed widget may still have a running upload queue.
          reportBusy();
        }}
      >
        {({ open, isLoading }) => (
          <button type="button" disabled={locked || remaining === 0 || isLoading}
            onClick={() => {
              failed.current = false; setError(""); setMessage("");
              openRef.current = true; setWidgetOpen(true); reportBusy();
              try { open(); } catch {
                openRef.current = false; setWidgetOpen(false); reportBusy();
                setError("Unable to open the upload widget.");
              }
            }}
            className="flex min-h-40 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/25 bg-white/[0.035] px-4 py-6 text-center hover:border-[#03CEA4] disabled:cursor-not-allowed disabled:opacity-50">
            {uploading ? <Loader2 className="mb-3 size-8 animate-spin text-[#03CEA4]"/> : <ImagePlus className="mb-3 size-8 text-[#03CEA4]"/>}
            <span className="text-sm font-semibold">{isLoading ? "Loading uploader..." : uploading ? "Uploading..." : widgetOpen ? "Upload window open" : remaining === 0 ? "Gallery full" : "Upload product images"}</span>
            <span className="mt-2 text-xs text-white/55">JPG, PNG or WebP · Up to 10 MB per image</span>
            <span className="mt-2 text-xs text-[#03CEA4]">{remaining} slots remaining</span>
          </button>
        )}
      </CldUploadWidget>
      {images.length > 0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((url, index) => (
          <div key={url} className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-white/[0.035]">
            <div className="relative aspect-square bg-white">
              <Preview url={url} index={index}/>
              {index === 0 && <span className="absolute left-2 top-2 rounded-full bg-[#EAC435] px-2 py-1 text-[10px] font-bold text-[#07111F]">Main image</span>}
              <button type="button" disabled={locked} onClick={() => remove(url)} aria-label={`Remove image ${index + 1}`} className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-[#07111F]/90 text-white hover:bg-[#FB4D3D] disabled:opacity-50"><Trash2 className="size-4"/></button>
            </div>
            <div className="flex items-center justify-between gap-1 p-2">
              <span className="text-xs text-white/60">Image {index + 1}</span>
              <div className="flex items-center">
                <button type="button" disabled={locked || index === 0} onClick={() => move(index, index - 1)} aria-label={`Move image ${index + 1} left`} className={action}><ArrowLeft className="size-4"/></button>
                <button type="button" disabled={locked || index === images.length - 1} onClick={() => move(index, index + 1)} aria-label={`Move image ${index + 1} right`} className={action}><ArrowRight className="size-4"/></button>
              </div>
            </div>
            {index !== 0 && <button type="button" disabled={locked} onClick={() => move(index, 0)} className="flex w-full items-center justify-center gap-1.5 border-t border-white/10 py-2 text-xs text-[#EAC435] hover:bg-white/5 disabled:opacity-50"><Star className="size-3"/> Set as main</button>}
          </div>
        ))}
      </div>}
      <p className="text-xs leading-5 text-white/50">Choose your category before uploading. Removing an image only detaches it when you save; the original stays in Cloudinary.</p>
    </div>
  );
}
