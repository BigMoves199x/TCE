
import { v2 as cloudinary } from "cloudinary";

import { requireAdmin } from "@/lib/require-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const UPLOAD_FOLDER = "tce/products";

/*
 * Parameters that would let a signature target an existing asset
 * (overwrite, rename or delete it) or send upload details to another
 * server. Product uploads never need them, so they are never signed.
 */
const FORBIDDEN_PARAMS = [
  "public_id",
  "public_ids",
  "from_public_id",
  "to_public_id",
  "overwrite",
  "invalidate",
  "notification_url",
  "eager_notification_url",
];

export async function POST(request: Request) {
  try {
    // Only administrators can upload product images.
    const authorization = await requireAdmin();

    if (!authorization.authorized) {
      return authorization.response;
    }

    const body = await request.json();
    const { paramsToSign } = body;

    if (
      !paramsToSign ||
      typeof paramsToSign !== "object" ||
      Array.isArray(paramsToSign)
    ) {
      return Response.json(
        { error: "Missing or invalid paramsToSign" },
        { status: 400 },
      );
    }

    const forbiddenParam = FORBIDDEN_PARAMS.find(
      (param) => param in paramsToSign,
    );

    if (
      forbiddenParam ||
      ("folder" in paramsToSign &&
        paramsToSign.folder !== UPLOAD_FOLDER)
    ) {
      return Response.json(
        { error: "These upload parameters are not allowed" },
        { status: 400 },
      );
    }

    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!apiSecret) {
      console.error("[CLOUDINARY] API secret is missing");

      return Response.json(
        { error: "Cloudinary API secret is not configured" },
        { status: 500 },
      );
    }

    // Validate the timestamp supplied by the upload widget.
    const serverTimestamp = Math.floor(Date.now() / 1000);
    const uploadTimestamp = Number(paramsToSign.timestamp);

    if (
      !Number.isSafeInteger(uploadTimestamp) ||
      uploadTimestamp <= 0
    ) {
      return Response.json(
        { error: "Invalid Cloudinary upload timestamp" },
        { status: 400 },
      );
    }

    const timeDifference = serverTimestamp - uploadTimestamp;

    console.log("[CLOUDINARY TIMESTAMP CHECK]", {
      serverTime: new Date().toISOString(),
      serverTimestamp,
      uploadTime: new Date(
        uploadTimestamp * 1000,
      ).toISOString(),
      uploadTimestamp,
      differenceInSeconds: timeDifference,
      differenceInMinutes: timeDifference / 60,
    });

    if (Math.abs(timeDifference) >= 3600) {
      return Response.json(
        {
          error: "Upload timestamp has expired or is incorrect.",
          serverTimestamp,
          uploadTimestamp,
          differenceInSeconds: timeDifference,
        },
        { status: 400 },
      );
    }

    // Sign the original parameters without modifying the timestamp.
    const signature = cloudinary.utils.api_sign_request(
      paramsToSign,
      apiSecret,
    );

    return Response.json(
      { signature },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("[CLOUDINARY SIGNATURE ERROR]", error);

    return Response.json(
      { error: "Failed to sign Cloudinary upload" },
      { status: 500 },
    );
  }
}
