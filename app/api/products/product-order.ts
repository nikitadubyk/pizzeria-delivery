import { notFoundError } from "@/app/api/common/repository-errors";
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

const STEP = 1000;
const positionSelect = { id: true, sortOrder: true } as const;

export async function getProductMoveChanges(
  productId: string,
  { direction, neighborId }: ProductMoveRequest,
  neighbors: (up: boolean, take: number) => Promise<ProductPosition[]>,
  loadCategory: () => Promise<ProductPosition[]>
): Promise<ProductPosition[]> {
  const up = direction === "up";
  const [neighbor, next] = await neighbors(up, 2);
  if (neighbor?.id !== neighborId) {
    const [opposite] = await neighbors(!up, 1);
    if (opposite?.id === neighborId) return [];
    throw new ApiError(
      "Порядок продуктов изменился. Попробуйте ещё раз",
      HttpStatus.CONFLICT
    );
  }
  const step = up ? -1 : 1;
  const target = between(neighbor.sortOrder, next?.sortOrder, step);
  if (target !== null) return [{ id: productId, sortOrder: target }];

  // Only a saturated interval requires re-spacing the whole category.
  const positions = await loadCategory();
  const index = positions.findIndex((p) => p.id === productId);
  if (index < 0) throw notFoundError("product");
  [positions[index], positions[index + step]] = [
    positions[index + step],
    positions[index],
  ];
  return spacedPositions(positions);
}

function between(
  neighbor: number,
  next: number | undefined,
  step: number
): number | null {
  const gap =
    next === undefined
      ? step < 0
        ? neighbor + 1
        : PRODUCT_SORT_ORDER_MAX - neighbor + 1
      : Math.abs(next - neighbor);
  if (gap < 2) return null;
  const distance = Math.floor(gap / 2);
  return next === undefined
    ? neighbor + step * Math.min(STEP, distance)
    : Math.floor((neighbor + next) / 2);
}

function spacing(count: number): number {
  return Math.min(STEP, Math.floor(PRODUCT_SORT_ORDER_MAX / (count + 1)));
}
function spacedPositions(
  positions: readonly ProductPosition[]
): ProductPosition[] {
  const stride = spacing(positions.length);
  return positions.flatMap(({ id, sortOrder }, index) => {
    const target = (index + 1) * stride;
    return target === sortOrder ? [] : [{ id, sortOrder: target }];
  });
}

export async function moveProduct(
  db: ProductDb,
  productId: string,
  input: ProductMoveRequest
): Promise<void> {
  const product = await db.product.findUniqueOrThrow({
    where: { id: productId },
    select: { ...positionSelect, categoryId: true },
  });
  const { categoryId, sortOrder } = product;
  const neighbors = (up: boolean, take: number) => {
    const op = up ? "lt" : "gt";
    const order = up ? "desc" : "asc";
    return db.product.findMany({
      where: {
        categoryId,
        OR: [
          { sortOrder: { [op]: sortOrder } },
          { sortOrder, id: { [op]: productId } },
        ],
      },
      select: positionSelect,
      orderBy: [{ sortOrder: order }, { id: order }],
      take,
    });
  };
  const changes = await getProductMoveChanges(productId, input, neighbors, () =>
    findCategoryProductPositions(db, categoryId)
  );
  await writeProductPositions(db, changes);
}

function findCategoryProductPositions(
  db: ProductDb,
  categoryId: string
): Promise<ProductPosition[]> {
  return db.product.findMany({
    where: { categoryId },
    select: positionSelect,
    orderBy: productOrder,
  });
}

async function writeProductPositions(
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
  const lastSortOrder = last?.sortOrder ?? 0;
  if (lastSortOrder <= PRODUCT_SORT_ORDER_MAX - STEP)
    return lastSortOrder + STEP;

  const positions = await findCategoryProductPositions(db, categoryId);
  await writeProductPositions(db, spacedPositions(positions));
  return (positions.length + 1) * spacing(positions.length);
}
