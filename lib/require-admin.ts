
import "server-only";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { redirect } from "next/navigation";

/*
 * Returns the signed-in administrator, or null.
 * The role is always read from the database, never from the session token.
 */
export async function getAdminUser() {
  const session = await auth();

  if (!session?.user?.id) {
    return null;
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

  return user && user.role === "ADMIN" ? user : null;
}

/*
 * Guard for admin pages. Call it in the page itself, not only in the
 * layout: layouts are not re-rendered on client-side navigation, so a
 * layout check alone does not protect the data a page loads.
 */
export async function requireAdminPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const admin = await getAdminUser();

  if (!admin) {
    redirect("/");
  }

  return admin;
}

/*
 * Guard for admin API routes.
 */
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
