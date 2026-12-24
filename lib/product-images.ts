export const PRODUCT_IMAGE_ROOT = "tce/products";

export type ProductImageMetadata = {
  url: string;
  publicId: string;
  width: number;
  height: number;
};

const SEGMENT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Seeded child slugs contain their parent's full slug.
export function productImageFolder(slugs: string[]): string {
  if (!slugs.length || slugs.length > 3) return PRODUCT_IMAGE_ROOT;
  const segments = slugs.map((slug, index) => {
    const parent = slugs[index - 1];
    return parent && slug.startsWith(parent + "-")
      ? slug.slice(parent.length + 1)
      : slug;
  });
  if (segments.some(s => !SEGMENT.test(s) || s.length > 100)) {
    return PRODUCT_IMAGE_ROOT;
  }
  return [PRODUCT_IMAGE_ROOT, ...segments].join("/");
}

export function isProductImageFolder(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (value === PRODUCT_IMAGE_ROOT) return true;
  if (!value.startsWith(PRODUCT_IMAGE_ROOT + "/")) return false;
  const parts = value.slice(PRODUCT_IMAGE_ROOT.length + 1).split("/");
  return parts.length <= 3 && parts.every(p => p.length <= 100 && SEGMENT.test(p));
}

// Accept only original, versioned image-upload URLs belonging to this cloud.
function parseOriginal(url: string) {
  try {
    const parsed = new URL(url);
    const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    if (!cloud || parsed.origin !== "https://res.cloudinary.com" ||
        parsed.username || parsed.password || parsed.search || parsed.hash) return null;
    const prefix = "/" + cloud + "/image/upload/";
    if (!parsed.pathname.startsWith(prefix)) return null;
    const path = parsed.pathname.slice(prefix.length);
    const match = /^v\d+\/([a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*)\.(jpg|jpeg|png|webp)$/i.exec(path);
    return match ? { parsed, prefix, path, publicId: match[1] } : null;
  } catch { return null; }
}

export function publicIdFromImageUrl(url: string): string | null {
  return parseOriginal(url)?.publicId ?? null;
}

export function productPreviewUrl(url: string): string {
  const original = parseOriginal(url);
  if (!original) return url;
  return original.parsed.origin + original.prefix +
    "c_pad,w_640,h_640,b_white/f_auto/q_auto/" + original.path;
}
