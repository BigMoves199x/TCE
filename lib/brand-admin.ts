import "server-only";

import { z } from "zod";
import { NextResponse } from "next/server";

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();

const optionalUrl = z.string().trim().url().refine(value => /^https?:\/\//i.test(value), {
  message: "Enter a valid HTTP or HTTPS URL.",
}).nullable().optional();

export const brandSchema = z.object({
  name: z.string().trim().min(2, "Brand name is required.").max(150),
  description: optionalText(3000),
  logoUrl: optionalUrl,
  website: optionalUrl,
  country: optionalText(100),
  isActive: z.boolean().optional(),
  featured: z.boolean().optional(),
}).strict();

export const updateBrandSchema = brandSchema.partial().refine(data => Object.keys(data).length > 0, {
  message: "Provide at least one field to update.",
});

export const brandSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  logoUrl: true,
  website: true,
  country: true,
  isActive: true,
  featured: true,
  _count: { select: { products: true } },
} as const;

export function slugifyBrand(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export class BrandError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
    this.name = "BrandError";
  }
}

export function handleBrandError(error: unknown, fallback: string) {
  if (error instanceof BrandError) {
    return NextResponse.json({ success: false, error: error.message }, { status: error.status });
  }

  if (error instanceof SyntaxError) {
    return NextResponse.json({ success: false, error: "Invalid JSON request." }, { status: 400 });
  }

  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : null;

  if (code === "P2002") {
    return NextResponse.json({ success: false, error: "A brand with this name or slug already exists." }, { status: 409 });
  }

  if (code === "P2025") {
    return NextResponse.json({ success: false, error: "Brand not found." }, { status: 404 });
  }

  if (code === "P2034") {
    return NextResponse.json({ success: false, error: "The catalogue changed. Please try again." }, { status: 409 });
  }

  console.error("[BRAND_ERROR]", error);

  return NextResponse.json({ success: false, error: fallback }, { status: 500 });
}