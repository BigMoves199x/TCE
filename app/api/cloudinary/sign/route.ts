
import { v2 as cloudinary } from "cloudinary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export async function POST(request: Request) {
  try {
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
