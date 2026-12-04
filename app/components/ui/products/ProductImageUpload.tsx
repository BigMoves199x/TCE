
"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { CldUploadWidget } from "next-cloudinary";
import {
  ImagePlus,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Star,
} from "lucide-react";

type ProductImageUploadProps = {
  images: string[];
  onChange: (images: string[]) => void;
  maxImages?: number;
};

type CloudinaryUploadInfo = {
  secure_url?: string;
  public_id?: string;
  width?: number;
  height?: number;
  format?: string;
};

export default function ProductImageUpload({
  images,
  onChange,
  maxImages = 5,
}: ProductImageUploadProps) {
  const imagesRef = useRef(images);
  const uploadFailed = useRef(false);

  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const remainingImages = Math.max(0, maxImages - images.length);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  function updateImages(updatedImages: string[]) {
    imagesRef.current = updatedImages;
    onChange(updatedImages);
  }

  function addImage(imageUrl: string) {
    if (!imageUrl) return;

    if (imagesRef.current.includes(imageUrl)) return;

    if (imagesRef.current.length >= maxImages) {
      setError(`You can only upload ${maxImages} images.`);
      return;
    }

    const updatedImages = [
      ...imagesRef.current,
      imageUrl,
    ];

    updateImages(updatedImages);

    console.log("[PRODUCT IMAGE UPLOADED]", imageUrl);
    console.log("[PRODUCT IMAGES]", updatedImages);

    setMessage("Image uploaded successfully.");
  }

  function removeImage(imageUrl: string) {
    updateImages(
      imagesRef.current.filter((image) => image !== imageUrl),
    );

    setError(null);
    setMessage("Image removed.");
  }

  function makeMainImage(imageUrl: string) {
    updateImages([
      imageUrl,
      ...imagesRef.current.filter((image) => image !== imageUrl),
    ]);

    setMessage("Main product image updated.");
  }

  return (
    <div className="space-y-5">
      {/* HEADER */}

      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Product images
          </h3>

          <p className="mt-1 text-xs leading-6 text-white/50">
            Upload up to {maxImages} images. The first image
            will be used as the main product image.
          </p>
        </div>

        <span className="shrink-0 rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60">
          {images.length}/{maxImages}
        </span>
      </div>

      {/* UPLOAD STATUS */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#FB4D3D]/25 bg-[#FB4D3D]/10 p-4 text-sm text-red-300"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {message && !error && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-[#03CEA4]/20 bg-[#03CEA4]/10 p-3 text-xs text-[#03CEA4]"
        >
          <CheckCircle2 className="size-4 shrink-0" />
          {message}
        </div>
      )}

      {/* UPLOAD WIDGET */}

      <CldUploadWidget
        signatureEndpoint="/api/cloudinary/sign"
        options={{
          multiple: true,
          maxFiles: Math.max(1, remainingImages),
          resourceType: "image",
          folder: "tce/products",
          sources: ["local", "url", "camera"],
          clientAllowedFormats: [
            "jpg",
            "jpeg",
            "png",
            "webp",
          ],
          maxFileSize: 10_000_000,
          showAdvancedOptions: false,
          cropping: false,
        }}
        onQueuesStart={() => {
          uploadFailed.current = false;
          setIsUploading(true);
          setError(null);
          setMessage(null);
        }}
        onSuccess={(result) => {
          console.log("[CLOUDINARY RESULT]", result);

          if (!result?.info || typeof result.info === "string") {
            uploadFailed.current = true;
            setError("Cloudinary did not return valid image information.");
            return;
          }

          const uploadInfo = result.info as CloudinaryUploadInfo;

          if (!uploadInfo.secure_url) {
            uploadFailed.current = true;
            setError("The uploaded image URL could not be retrieved.");
            return;
          }

          addImage(uploadInfo.secure_url);
        }}
        onError={(uploadError) => {
          console.error("[CLOUDINARY UPLOAD ERROR]", uploadError);

          uploadFailed.current = true;
          setIsUploading(false);
          setError(
            "Image upload failed. Please check the file and try again.",
          );
        }}
        onQueuesEnd={(_, { widget }) => {
          setIsUploading(false);

          if (!uploadFailed.current) {
            widget.close();
          }
        }}
        onClose={() => {
          setIsUploading(false);
        }}
      >
        {({ open }) => (
          <button
            type="button"
            disabled={remainingImages === 0 || isUploading}
            onClick={() => {
              uploadFailed.current = false;
              setError(null);
              setMessage(null);
              open();
            }}
            className="group flex min-h-44 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-white/[0.025] px-6 py-8 text-center transition-colors hover:border-[#03CEA4]/60 hover:bg-[#03CEA4]/5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-[#03CEA4]/10 text-[#03CEA4]">
              {isUploading ? (
                <Loader2 className="size-6 animate-spin" />
              ) : (
                <ImagePlus className="size-6" strokeWidth={1.5} />
              )}
            </span>

            <span className="text-sm font-semibold text-white">
              {isUploading
                ? "Uploading images..."
                : remainingImages === 0
                  ? "Maximum images uploaded"
                  : "Upload product images"}
            </span>

            <span className="mt-2 text-xs text-white/45">
              JPG, PNG or WebP. Maximum 10 MB per image.
            </span>

            <span className="mt-3 text-xs font-medium text-[#03CEA4]">
              {remainingImages} image slots remaining
            </span>
          </button>
        )}
      </CldUploadWidget>

      {/* IMAGE PREVIEWS */}

      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((imageUrl, index) => (
            <div
              key={imageUrl}
              className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035]"
            >
              <div className="group relative aspect-square overflow-hidden">
                <Image
                  src={imageUrl}
                  alt={`Product image ${index + 1}`}
                  fill
                  sizes="(max-width: 640px) 50vw, 250px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />

                {index === 0 && (
                  <span className="absolute left-2 top-2 rounded-full bg-[#EAC435] px-3 py-1.5 text-[10px] font-bold text-[#07111F]">
                    Main image
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => removeImage(imageUrl)}
                  aria-label={`Remove product image ${index + 1}`}
                  className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-[#07111F]/80 text-white transition-colors hover:bg-[#FB4D3D]"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 p-3">
                <span className="text-[11px] text-white/50">
                  Image {index + 1}
                </span>

                {index !== 0 ? (
                  <button
                    type="button"
                    onClick={() => makeMainImage(imageUrl)}
                    className="inline-flex items-center gap-1.5 text-[10px] font-medium text-white/60 transition-colors hover:text-[#EAC435]"
                  >
                    <Star className="size-3" />
                    Set as main
                  </button>
                ) : (
                  <CheckCircle2 className="size-4 text-[#03CEA4]" />
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* UPLOAD GUIDANCE */}

      <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4">
        <p className="text-xs font-medium text-white/80">
          Product photography
        </p>

        <p className="mt-2 text-xs leading-6 text-white/45">
          Use square images with a consistent background.
          For Sip &amp; Paint products, use the complete
          painting pack photograph as the main image,
          followed by the canvas design and coloured reference.
        </p>

        <p className="mt-2 text-xs text-[#EAC435]">
          Images are linked to the product when you save the product form.
        </p>
      </div>
    </div>
  );
}
