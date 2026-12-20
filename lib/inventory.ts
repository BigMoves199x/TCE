import "server-only";

import type { Prisma } from "@/app/generated/prisma/client";

type Transaction = Prisma.TransactionClient;

export type InventoryItem = {
  productId: string;
  quantity: number;
};

export class InventoryError extends Error {
  constructor(
    message: string,
    public productId?: string,
  ) {
    super(message);
    this.name = "InventoryError";
  }
}

export function getAvailableStock(product: {
  stock: number;
  reservedStock: number;
}) {
  return Math.max(0, product.stock - product.reservedStock);
}

function normalizeItems(items: InventoryItem[]) {
  const quantities = new Map<string, number>();

  for (const item of items) {
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new InventoryError(
        "Invalid inventory quantity.",
        item.productId,
      );
    }

    const quantity =
      (quantities.get(item.productId) ?? 0) + item.quantity;

    if (!Number.isSafeInteger(quantity) || quantity > 20) {
      throw new InventoryError(
        "Maximum product quantity exceeded.",
        item.productId,
      );
    }

    quantities.set(item.productId, quantity);
  }

  return Array.from(quantities, ([productId, quantity]) => ({
    productId,
    quantity,
  })).sort((a, b) => a.productId.localeCompare(b.productId));
}

export async function reserveInventory(
  tx: Transaction,
  items: InventoryItem[],
) {
  for (const item of normalizeItems(items)) {
    const product = await tx.product.findUnique({
      where: { id: item.productId },
      select: {
        id: true,
        name: true,
        stock: true,
        reservedStock: true,
        status: true,
      },
    });

    if (!product || product.status !== "PUBLISHED") {
      throw new InventoryError(
        "This product is no longer available.",
        item.productId,
      );
    }

    if (
      product.reservedStock < 0 ||
      product.stock < product.reservedStock
    ) {
      throw new InventoryError(
        "Invalid inventory balance. Please contact support.",
        product.id,
      );
    }

    const available = getAvailableStock(product);

    if (available < item.quantity) {
      throw new InventoryError(
        `Only ${available} units of ${product.name} are available.`,
        product.id,
      );
    }

    const updated = await tx.product.updateMany({
      where: {
        id: product.id,
        status: "PUBLISHED",
        stock: product.stock,
        reservedStock: product.reservedStock,
      },
      data: {
        reservedStock: {
          increment: item.quantity,
        },
      },
    });

    if (updated.count !== 1) {
      throw new InventoryError(
        "Product inventory changed. Please try again.",
        product.id,
      );
    }
  }
}

/*
 * Call only after server-side payment verification.
 * The caller must atomically transition the order from
 * RESERVED to COMMITTED within the same transaction.
 */
export async function commitInventory(
  tx: Transaction,
  items: InventoryItem[],
) {
  for (const item of normalizeItems(items)) {
    const updated = await tx.product.updateMany({
      where: {
        id: item.productId,
        stock: {
          gte: item.quantity,
        },
        reservedStock: {
          gte: item.quantity,
        },
      },
      data: {
        stock: {
          decrement: item.quantity,
        },
        reservedStock: {
          decrement: item.quantity,
        },
      },
    });

    if (updated.count !== 1) {
      throw new InventoryError(
        "Unable to commit reserved inventory.",
        item.productId,
      );
    }
  }
}

/*
 * Call only after confirming that payment cannot succeed.
 * The caller must atomically transition the order from
 * RESERVED to RELEASED within the same transaction.
 */
export async function releaseInventory(
  tx: Transaction,
  items: InventoryItem[],
) {
  for (const item of normalizeItems(items)) {
    const updated = await tx.product.updateMany({
      where: {
        id: item.productId,
        reservedStock: {
          gte: item.quantity,
        },
      },
      data: {
        reservedStock: {
          decrement: item.quantity,
        },
      },
    });

    if (updated.count !== 1) {
      throw new InventoryError(
        "Unable to release reserved inventory.",
        item.productId,
      );
    }
  }
}