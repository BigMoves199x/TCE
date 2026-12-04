
import "server-only";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function requireAdmin() {
  const session = await auth();

  if (!session?.user?.id) {
    return {
      authorized: false as const,
      response: NextResponse.json(
        {
          success: false,
          error: "Authentication required.",
        },
        { status: 401 },
      ),
    };
  }

  const user = await prisma.user.findUnique({
    where: {
      id: session.user.id,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  if (!user || user.role !== "ADMIN") {
    return {
      authorized: false as const,
      response: NextResponse.json(
        {
          success: false,
          error: "Administrator access required.",
        },
        { status: 403 },
      ),
    };
  }

  return {
    authorized: true as const,
    user,
  };
}
