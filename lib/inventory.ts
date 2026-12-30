import "server-only";

import type { Prisma } from "@/app/generated/prisma/client";


type Transaction = Prisma.TransactionClient;

type InventoryAction = "RESERVE" | "COMMIT" | "RELEASE";

const MAX_INT = 2_147_483_647;

export class InventoryError extends Error {
  constructor(
    message: string,
    public status = 409,
  ) {
    super(message);
    this.name = "InventoryError";
  }
}

type InventoryLine = {
  productId: string;
  variantId: string | null;
  name: string;
  quantity: number;
  unitPrice: number;
};

// ========================================
// AVAILABLE STOCK
// ========================================

export function getAvailableStock(
  stock: number,
  reservedStock: number,
) {
  return Math.max(0, stock - reservedStock);
}

// ========================================
// VALIDATE INVENTORY COUNTERS
// ========================================

function validateCounters(
  stock: number,
  reservedStock: number,
) {
  if (
    !Number.isSafeInteger(stock) ||
    !Number.isSafeInteger(reservedStock) ||
    stock < 0 ||
    stock > MAX_INT ||
    reservedStock < 0 ||
    reservedStock > stock
  ) {
    throw new InventoryError(
      "Invalid inventory configuration.",
    );
  }
}

// ========================================
// CALCULATE INVENTORY CHANGES
// ========================================

function calculateMovement(
  action: InventoryAction,
  stock: number,
  reservedStock: number,
  quantity: number,
  name: string,
) {
  validateCounters(stock, reservedStock);

  if (
    !Number.isSafeInteger(quantity) ||
    quantity <= 0 ||
    quantity > MAX_INT
  ) {
    throw new InventoryError(
      `Invalid inventory quantity for ${name}.`,
      400,
    );
  }

  if (action === "RESERVE") {
    const available = getAvailableStock(
      stock,
      reservedStock,
    );

    if (available < quantity) {
      throw new InventoryError(
        `Only ${available} unit(s) of ${name} are available.`,
      );
    }

    return {
      stockAfter: stock,
      reservedAfter: reservedStock + quantity,
      movementType: "RESERVATION" as const,
      movementQuantity: quantity,
    };
  }

  if (reservedStock < quantity) {
    throw new InventoryError(
      `Insufficient reserved inventory for ${name}.`,
    );
  }

  if (action === "COMMIT") {
    return {
      stockAfter: stock - quantity,
      reservedAfter: reservedStock - quantity,
      movementType: "SALE" as const,
      movementQuantity: -quantity,
    };
  }

  return {
    stockAfter: stock,
    reservedAfter: reservedStock - quantity,
    movementType: "RELEASE" as const,
    movementQuantity: -quantity,
  };
}

// ========================================
// UPDATE ONE INVENTORY LINE
// ========================================

async function updateInventoryLine(
  tx: Transaction,
  line: InventoryLine,
  action: InventoryAction,
  reference: string,
) {
  const product = await tx.product.findUnique({
    where: {
      id: line.productId,
    },
    select: {
      id: true,
      name: true,
      status: true,
      productType: true,
      inventoryMode: true,
      stock: true,
      reservedStock: true,
      price: true,
    },
  });

  if (!product) {
    throw new InventoryError(
      "Product could not be found.",
      404,
    );
  }

  // Only new reservations require a published product.
  // Existing reservations may still need to be released.
  if (
    action === "RESERVE" &&
    product.status !== "PUBLISHED"
  ) {
    throw new InventoryError(
      `${product.name} is no longer available.`,
    );
  }

  // ======================================
  // VARIANT INVENTORY
  // ======================================

  if (line.variantId) {
    const variant = await tx.productVariant.findUnique({
      where: {
        id: line.variantId,
      },
      select: {
        id: true,
        productId: true,
        name: true,
        status: true,
        stock: true,
        reservedStock: true,
        price: true,
      },
    });

    if (
      !variant ||
      variant.productId !== product.id
    ) {
      throw new InventoryError(
        "Invalid product variant.",
      );
    }

    const name =
      `${product.name} — ${variant.name}`;

    if (action === "RESERVE") {
      if (
        product.productType !== "VARIABLE" ||
        product.inventoryMode !== "VARIANT" ||
        variant.status !== "ACTIVE"
      ) {
        throw new InventoryError(
          `${name} is unavailable.`,
        );
      }

      if (variant.price !== line.unitPrice) {
        throw new InventoryError(
          `The price of ${name} has changed. Please return to checkout.`,
        );
      }
    }

    const movement = calculateMovement(
      action,
      variant.stock,
      variant.reservedStock,
      line.quantity,
      name,
    );

    const updated = await tx.productVariant.updateMany({
      where: {
        id: variant.id,
        productId: product.id,
        stock: variant.stock,
        reservedStock: variant.reservedStock,
      },
      data: {
        stock: movement.stockAfter,
        reservedStock: movement.reservedAfter,
      },
    });

    if (updated.count !== 1) {
      throw new InventoryError(
        `Inventory changed for ${name}. Please try again.`,
      );
    }

    await tx.inventoryMovement.create({
      data: {
        productId: product.id,
        variantId: variant.id,

        type: movement.movementType,
        quantity: movement.movementQuantity,

        stockBefore: variant.stock,
        stockAfter: movement.stockAfter,

        reservedBefore: variant.reservedStock,
        reservedAfter: movement.reservedAfter,

        reference,
        reason: `Order inventory ${action.toLowerCase()}`,
      },
    });

    return;
  }

  // ======================================
  // SIMPLE PRODUCT INVENTORY
  // ======================================

  if (action === "RESERVE") {
    if (
      product.productType !== "SIMPLE" ||
      product.inventoryMode !== "PRODUCT"
    ) {
      throw new InventoryError(
        `Select a valid variant for ${product.name}.`,
      );
    }

    if (product.price !== line.unitPrice) {
      throw new InventoryError(
        `The price of ${product.name} has changed. Please return to checkout.`,
      );
    }
  }

  const movement = calculateMovement(
    action,
    product.stock,
    product.reservedStock,
    line.quantity,
    product.name,
  );

  const updated = await tx.product.updateMany({
    where: {
      id: product.id,
      stock: product.stock,
      reservedStock: product.reservedStock,
    },
    data: {
      stock: movement.stockAfter,
      reservedStock: movement.reservedAfter,
    },
  });

  if (updated.count !== 1) {
    throw new InventoryError(
      `Inventory changed for ${product.name}. Please try again.`,
    );
  }

  await tx.inventoryMovement.create({
    data: {
      productId: product.id,

      type: movement.movementType,
      quantity: movement.movementQuantity,

      stockBefore: product.stock,
      stockAfter: movement.stockAfter,

      reservedBefore: product.reservedStock,
      reservedAfter: movement.reservedAfter,

      reference,
      reason: `Order inventory ${action.toLowerCase()}`,
    },
  });
}

// ========================================
// PROCESS ORDER INVENTORY
// ========================================

async function processOrderInventory(
  tx: Transaction,
  orderId: string,
  action: InventoryAction,
  expiresAt?: Date,
) {
  const order = await tx.order.findUnique({
    where: {
      id: orderId,
    },
    select: {
      id: true,
      orderNumber: true,
      inventoryStatus: true,
      paymentStatus: true,
      fulfillmentStatus: true,

      items: {
        select: {
          productId: true,
          variantId: true,
          productName: true,
          quantity: true,
          unitPrice: true,
        },
      },
    },
  });

  if (!order) {
    throw new InventoryError(
      "Order not found.",
      404,
    );
  }

  const expectedStatus =
    action === "RESERVE" ? "NONE" : "RESERVED";

  const nextStatus =
    action === "RESERVE"
      ? "RESERVED"
      : action === "COMMIT"
        ? "COMMITTED"
        : "RELEASED";

  // Avoid processing an identical operation twice.
  if (order.inventoryStatus === nextStatus) {
    return {
      success: true,
      alreadyProcessed: true,
      inventoryStatus: nextStatus,
    };
  }

  if (order.inventoryStatus !== expectedStatus) {
    throw new InventoryError(
      "Invalid order inventory transition.",
    );
  }

  if (action === "RESERVE") {
    if (
      order.paymentStatus !== "PENDING" ||
      order.fulfillmentStatus === "CANCELLED"
    ) {
      throw new InventoryError(
        "Order cannot reserve inventory.",
      );
    }

    if (
      !expiresAt ||
      !Number.isFinite(expiresAt.getTime()) ||
      expiresAt.getTime() <= Date.now()
    ) {
      throw new InventoryError(
        "Invalid reservation expiration.",
      );
    }
  }

  // Payment verification must mark the order as PAID
  // within the SAME transaction before committing stock.
  if (
    action === "COMMIT" &&
    order.paymentStatus !== "PAID"
  ) {
    throw new InventoryError(
      "Payment must be verified before stock is deducted.",
    );
  }

  if (action === "RELEASE") {
    if (
      order.paymentStatus === "PAID" ||
      order.paymentStatus === "REFUNDED"
    ) {
      throw new InventoryError(
        "Cannot release inventory for a paid or refunded order.",
      );
    }

    const unresolved = await tx.paymentAttempt.findFirst({
      where: {
        orderId,
        status: {
          in: [
            "PENDING",
            "PROCESSING",
            "SUCCESSFUL",
          ],
        },
      },
      select: {
        id: true,
      },
    });

    if (unresolved) {
      throw new InventoryError(
        "Resolve outstanding payment attempts before releasing inventory.",
      );
    }
  }

  if (!order.items.length) {
    throw new InventoryError(
      "Order contains no items.",
    );
  }

  // Claim the inventory transition before changing stock.
  const claimed = await tx.order.updateMany({
    where: {
      id: order.id,
      inventoryStatus: expectedStatus,
      paymentStatus: order.paymentStatus,
      fulfillmentStatus: order.fulfillmentStatus,
    },
    data: {
      inventoryStatus: nextStatus,

      reservationExpiresAt:
        action === "RESERVE"
          ? expiresAt
          : null,
    },
  });

  if (claimed.count !== 1) {
    throw new InventoryError(
      "Order inventory changed. Please retry.",
    );
  }

  // Merge duplicate product/variant combinations.
  const lines = new Map<string, InventoryLine>();

  for (const item of order.items) {
    const key = JSON.stringify([
      item.productId,
      item.variantId,
    ]);

    const existing = lines.get(key);

    if (
      existing &&
      existing.unitPrice !== item.unitPrice
    ) {
      throw new InventoryError(
        "Conflicting order item prices.",
      );
    }

    if (
      !Number.isSafeInteger(item.quantity) ||
      item.quantity <= 0
    ) {
      throw new InventoryError(
        "Invalid order item quantity.",
      );
    }

    const quantity =
      (existing?.quantity ?? 0) + item.quantity;

    if (
      !Number.isSafeInteger(quantity) ||
      quantity > MAX_INT
    ) {
      throw new InventoryError(
        "Order quantity exceeds the supported limit.",
      );
    }

    lines.set(key, {
      productId: item.productId,
      variantId: item.variantId,
      name: item.productName,
      quantity,
      unitPrice: item.unitPrice,
    });
  }

  // Consistent processing order helps reduce lock conflicts.
  const sortedLines = [...lines.entries()].sort(
    ([a], [b]) => a.localeCompare(b),
  );

  for (const [, line] of sortedLines) {
    await updateInventoryLine(
      tx,
      line,
      action,
      order.id,
    );
  }

  return {
    success: true,
    alreadyProcessed: false,
    inventoryStatus: nextStatus,
  };
}

// ========================================
// PUBLIC INVENTORY SERVICE
// ========================================

export async function reserveOrderInventory(
  tx: Transaction,
  orderId: string,
  expiresAt: Date,
) {
  return processOrderInventory(
    tx,
    orderId,
    "RESERVE",
    expiresAt,
  );
}

export async function commitOrderInventory(
  tx: Transaction,
  orderId: string,
) {
  return processOrderInventory(
    tx,
    orderId,
    "COMMIT",
  );
}

export async function releaseOrderInventory(
  tx: Transaction,
  orderId: string,
) {
  return processOrderInventory(
    tx,
    orderId,
    "RELEASE",
  );
}