import {
  PRODUCT_SORT_ORDER_MAX,
  type ProductMoveRequest,
} from "@/api-contracts";
import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import { Prisma } from "@/app/generated/prisma/client";
import { getRestaurantDb, type RestaurantDb } from "@/lib/prisma";
import { withRetry } from "@/lib/retry";

type ProductDb = Pick<RestaurantDb, "product">;
type ProductPosition = { id: string; sortOrder: number };

export const productOrder = [
  { sortOrder: "asc" },
  { id: "asc" },
] satisfies Prisma.ProductOrderByWithRelationInput[];

function isWriteConflict(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  if (error.code === "P2034") return true;
  if (error.code !== "P2002") return false;

  const adapterError = error.meta?.driverAdapterError as
    { cause?: { constraint?: { fields?: string[] } } } | undefined;
  const fields = error.meta?.target ?? adapterError?.cause?.constraint?.fields;
  return (
    Array.isArray(fields) &&
    fields.includes("restaurantId") &&
    fields.includes("slug")
  );
}

export async function withProductOrderTransaction<T>(
  restaurantId: string,
  operation: (db: ProductDb) => Promise<T>
): Promise<T> {
  const db = getRestaurantDb(restaurantId);

  try {
    return await withRetry(
      () =>
        db.$transaction(operation, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        }),
      { maxAttempts: 3, shouldRetry: isWriteConflict }
    );
  } catch (error) {
    if (isWriteConflict(error)) {
      throw new ApiError(
        "Список продуктов изменился. Попробуйте ещё раз",
        HttpStatus.CONFLICT
      );
    }
    throw error;
  }
}

export function getProductMoveChanges(
  positions: readonly ProductPosition[],
  productId: string,
  { direction, neighborId }: ProductMoveRequest
): ProductPosition[] {
  const index = positions.findIndex(({ id }) => id === productId);
  if (index === -1) {
    throw new ApiError("Продукт не найден", HttpStatus.NOT_FOUND);
  }

  const step = direction === "up" ? -1 : 1;
  const neighborIndex = index + step;
  const product = positions[index];
  const neighbor = positions[neighborIndex];

  if (!neighbor || neighbor.id !== neighborId) {
    if (positions[index - step]?.id === neighborId) return [];
    throw new ApiError(
      "Порядок продуктов изменился. Попробуйте ещё раз",
      HttpStatus.CONFLICT
    );
  }

  if (
    new Set(positions.map(({ sortOrder }) => sortOrder)).size ===
    positions.length
  ) {
    return [
      { id: product.id, sortOrder: neighbor.sortOrder },
      { id: neighbor.id, sortOrder: product.sortOrder },
    ];
  }

  const reordered = [...positions];
  reordered[index] = neighbor;
  reordered[neighborIndex] = product;
  return getSequentialPositions(reordered);
}

function getSequentialPositions(
  positions: readonly ProductPosition[]
): ProductPosition[] {
  return positions.flatMap(({ id, sortOrder }, index) =>
    sortOrder === index ? [] : [{ id, sortOrder: index }]
  );
}

export function findCategoryProductPositions(
  db: ProductDb,
  categoryId: string
): Promise<ProductPosition[]> {
  return db.product.findMany({
    where: { categoryId },
    select: { id: true, sortOrder: true },
    orderBy: productOrder,
  });
}

export async function writeProductPositions(
  db: ProductDb,
  positions: readonly ProductPosition[]
): Promise<void> {
  for (const { id, sortOrder } of positions) {
    await db.product.update({
      where: { id },
      data: { sortOrder },
      select: { id: true },
    });
  }
}

export async function getNextProductSortOrder(
  db: ProductDb,
  categoryId: string
): Promise<number> {
  const last = await db.product.findFirst({
    where: { categoryId },
    select: { sortOrder: true },
    orderBy: { sortOrder: "desc" },
  });
  const lastSortOrder = last?.sortOrder ?? -1;
  if (lastSortOrder < PRODUCT_SORT_ORDER_MAX) return lastSortOrder + 1;

  const positions = await findCategoryProductPositions(db, categoryId);
  await writeProductPositions(db, getSequentialPositions(positions));
  return positions.length;
}
