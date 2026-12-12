import type { Prisma } from "@/app/generated/prisma/client";
import type { RestaurantDb, SuperAdminDb } from "@/lib/prisma";
import {
  LIST_SEARCH_MAX_LENGTH,
  type PaginatedResponse,
  type PaginationMeta,
  type ResolvedSearchPaginationQuery,
} from "@/api-contracts";
import * as yup from "yup";

export const MAX_LIST_OFFSET = 100_000;

export const createSearchPaginationSchema = ({
  defaultLimit,
  maxLimit,
}: {
  defaultLimit: number;
  maxLimit: number;
}) =>
  yup
    .object({
      page: yup
        .number()
        .integer("Номер страницы должен быть целым числом")
        .min(1, "Номер страницы должен быть не меньше 1")
        .default(1),
      limit: yup
        .number()
        .integer("Размер страницы должен быть целым числом")
        .min(1, "Размер страницы должен быть не меньше 1")
        .max(maxLimit, `Размер страницы не должен превышать ${maxLimit}`)
        .default(defaultLimit),
      search: yup
        .string()
        .trim()
        .max(
          LIST_SEARCH_MAX_LENGTH,
          `Поисковый запрос не должен превышать ${LIST_SEARCH_MAX_LENGTH} символов`
        )
        .transform((value) => (value === "" ? undefined : value))
        .optional(),
    })
    .test(
      "offset",
      "Слишком большой номер страницы",
      ({ page, limit }) => (page - 1) * limit <= MAX_LIST_OFFSET
    );

export function getOffsetPagination({
  page,
  limit,
}: ResolvedSearchPaginationQuery): { skip: number; take: number } {
  return { skip: (page - 1) * limit, take: limit };
}

export const createPaginationMeta = ({
  page,
  limit,
  total,
}: {
  page: number;
  limit: number;
  total: number;
}): PaginationMeta => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

export type Page<T> = { items: T[]; total: number };

export function mapPage<T, D>(
  { items, total }: Page<T>,
  { page, limit }: ResolvedSearchPaginationQuery,
  toDto: (item: T) => D
): PaginatedResponse<D> {
  return {
    items: items.map(toDto),
    pagination: createPaginationMeta({ page, limit, total }),
  };
}

export function nameFilter(search?: string) {
  return search
    ? { name: { contains: search, mode: "insensitive" as const } }
    : {};
}

export async function readPage<T>(
  db: RestaurantDb | SuperAdminDb,
  itemsQuery: Prisma.PrismaPromise<T[]>,
  totalQuery: Prisma.PrismaPromise<number>
): Promise<Page<T>> {
  const [items, total] = await db.$transaction([itemsQuery, totalQuery]);
  return { items, total };
}
