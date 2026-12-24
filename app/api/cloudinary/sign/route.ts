import { v2 as cloudinary } from "cloudinary";
import { requireAdmin } from "@/lib/require-admin";
import { isProductImageFolder } from "@/lib/product-images";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Only the minimal parameters needed by our signed widget are allowed.
// Never issue a signature for arbitrary Cloudinary API parameters.
const ALLOWED = new Set(["timestamp", "source", "folder", "asset_folder"]);
const respond = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin.authorized) return admin.response;

    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || !("paramsToSign" in body)) {
      return respond({ error: "Missing upload parameters." }, 400);
    }
    const params = body.paramsToSign;
    if (!params || typeof params !== "object" || Array.isArray(params)) {
      return respond({ error: "Invalid upload parameters." }, 400);
    }

    const values = params as Record<string, unknown>;
    const unexpected = Object.keys(values).filter(key => !ALLOWED.has(key));
    if (unexpected.length) {
      console.warn("[CLOUDINARY_UNSUPPORTED_PARAMS]", unexpected);
      return respond({ error: "Unsupported upload parameters." }, 400);
    }

    // Allow either folder key, never both, and confine uploads to our catalogue.
    const hasFolder = Object.hasOwn(values, "folder");
    const hasAssetFolder = Object.hasOwn(values, "asset_folder");
    if (hasFolder === hasAssetFolder ||
        !isProductImageFolder(hasFolder ? values.folder : values.asset_folder) ||
        values.source !== "uw") {
      return respond({ error: "Invalid product upload folder or source." }, 400);
    }

    const timestamp = values.timestamp;
    if ((typeof timestamp !== "number" && typeof timestamp !== "string") ||
        !/^\d+$/.test(String(timestamp))) {
      return respond({ error: "Invalid upload timestamp." }, 400);
    }
    const seconds = Number(timestamp);
    const now = Math.floor(Date.now() / 1000);
    if (!Number.isSafeInteger(seconds) || seconds <= 0 ||
        now - seconds >= 3600 || seconds - now > 60) {
      return respond({ error: "Upload timestamp is invalid or expired. Check your device clock." }, 400);
    }

    const secret = process.env.CLOUDINARY_API_SECRET;
    if (!secret) {
      console.error("[CLOUDINARY] API secret not configured");
      return respond({ error: "Image uploads are not configured." }, 503);
    }

    // All values have been validated; sign the exact widget payload.
    const signature = cloudinary.utils.api_sign_request(
      values as Record<string, string | number>, secret,
    );
    return respond({ signature });
  } catch (error) {
    if (error instanceof SyntaxError) return respond({ error: "Invalid JSON." }, 400);
    const code = typeof error === "object" && error !== null && "code" in error
      ? String(error.code) : "";
    if (["ETIMEDOUT", "P1001", "P1002", "P1017"].includes(code)) {
      return respond({ error: "Database temporarily unavailable. Retry the upload." }, 503);
    }
    console.error("[CLOUDINARY_SIGN_ERROR]", error);
    return respond({ error: "Unable to sign image upload." }, 500);
  }
}
