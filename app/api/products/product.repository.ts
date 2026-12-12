import { imageWrites } from "@/lib/images/image-repository";
import { getOffsetPagination, readPage } from "@/app/api/common/list-query";
import type { Prisma } from "@/app/generated/prisma/client";
import { getRestaurantDb } from "@/lib/prisma";
import {
  moveProduct,
  getNextProductSortOrder,
  productOrder,
  withProductOrderTransaction,
} from "./product-order";
import {
  productDetailsSelect,
  productListSelect,
  productImageSelect,
  productAvailabilitySelect,
} from "./product.projection";
import { variantChanges } from "./product-variant";
import type { ProductImage, ProductRepository } from "./types";

export const productRepository: ProductRepository = {
  findPage: async (
    restaurantId,
    { page, limit, search, categoryId, groupByCategory, isAvailable }
  ) => {
    const db = getRestaurantDb(restaurantId);
    const where: Prisma.ProductWhereInput = {
      categoryId,
      isAvailable,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
              {
                baseComposition: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            ],
          }
        : {}),
    };
    const { skip, take } = getOffsetPagination({ page, limit });
    const includeNeighbors =
      groupByCategory && !search && isAvailable === undefined;
    const leadingRows = includeNeighbors && skip > 0 ? 1 : 0;
    const { items: rows, total } = await readPage(
      db,
      db.product.findMany({
        where,
        select: productListSelect,
        orderBy: groupByCategory
          ? [
              { category: { sortOrder: "asc" } },
              { categoryId: "asc" },
              ...productOrder,
            ]
          : productOrder,
        skip: skip - leadingRows,
        take: take + leadingRows + (includeNeighbors ? 1 : 0),
      }),
      db.product.count({ where })
    );

    if (!includeNeighbors) return { items: rows, total };

    const items = rows.slice(leadingRows, leadingRows + take);
    const before = leadingRows ? rows[0] : undefined;
    const after = rows[leadingRows + take];
    return {
      items,
      total,
      pageNeighbors: {
        beforeProductId:
          before && before.categoryId === items[0]?.categoryId
            ? before.id
            : null,
        afterProductId:
          after && after.categoryId === items.at(-1)?.categoryId
            ? after.id
            : null,
      },
    };
  },
  ...imageWrites<ProductImage>({
    update: (restaurantId, args) =>
      getRestaurantDb(restaurantId).product.update(args),
    updateManyAndReturn: (restaurantId, args) =>
      getRestaurantDb(restaurantId).product.updateManyAndReturn({
        ...args,
        select: productImageSelect,
      }),
    updateMany: (restaurantId, args) =>
      getRestaurantDb(restaurantId).product.updateMany(args),
  }),
  findImage: (restaurantId, id) =>
    getRestaurantDb(restaurantId).product.findUnique({
      where: { id },
      select: productImageSelect,
    }),
  findById: async (restaurantId, productId) => {
    const db = getRestaurantDb(restaurantId);
    return db.product.findUnique({
      where: { id: productId },
      select: productDetailsSelect,
    });
  },
  categoryExists: async (restaurantId, categoryId) => {
    const db = getRestaurantDb(restaurantId);
    return Boolean(
      await db.category.findUnique({
        where: { id: categoryId },
        select: { id: true },
      })
    );
  },
  ingredientsCount: async (restaurantId, ingredientIds) =>
    getRestaurantDb(restaurantId).ingredient.count({
      where: { id: { in: [...ingredientIds] } },
    }),
  addonsCount: async (restaurantId, addonIds) =>
    getRestaurantDb(restaurantId).addon.count({
      where: { id: { in: [...addonIds] } },
    }),
  create: async (
    restaurantId,
    data,
    variants,
    removableIngredients,
    addons
  ) => {
    return withProductOrderTransaction(restaurantId, async (db) =>
      db.product.create({
        data: {
          ...data,
          sortOrder:
            data.sortOrder ??
            (await getNextProductSortOrder(db, data.categoryId)),
          restaurantId,
          variants: {
            create: [...variants],
          },
          removableIngredients: {
            create: [...removableIngredients],
          },
          addons: {
            create: [...addons],
          },
        },
        select: productDetailsSelect,
      })
    );
  },
  update: async (
    restaurantId,
    productId,
    data,
    variants,
    removableIngredients,
    addons
  ) => {
    const { categoryId, ...productData } = data;
    const save = (
      db: Pick<ReturnType<typeof getRestaurantDb>, "product">,
      sortOrder?: number
    ) =>
      db.product.update({
        where: { id: productId },
        data: {
          ...productData,
          sortOrder,
          ...(categoryId
            ? {
                category: {
                  connect: {
                    restaurantId_id: { restaurantId, id: categoryId },
                  },
                },
              }
            : {}),
          variants: variants
            ? variantChanges(restaurantId, variants)
            : undefined,
          ...(removableIngredients
            ? {
                removableIngredients: {
                  deleteMany: {},
                  create: [...removableIngredients],
                },
              }
            : {}),
          ...(addons
            ? {
                addons: {
                  deleteMany: {},
                  create: [...addons],
                },
              }
            : {}),
        },
        select: productDetailsSelect,
      });

    if (categoryId === undefined && productData.sortOrder === undefined) {
      return save(getRestaurantDb(restaurantId));
    }

    return withProductOrderTransaction(restaurantId, async (db) => {
      if (categoryId === undefined || productData.sortOrder !== undefined) {
        return save(db, productData.sortOrder);
      }

      const current = await db.product.findUniqueOrThrow({
        where: { id: productId },
        select: { categoryId: true },
      });
      const sortOrder =
        current.categoryId === categoryId
          ? undefined
          : await getNextProductSortOrder(db, categoryId);
      return save(db, sortOrder);
    });
  },
  move: (restaurantId, productId, input) =>
    withProductOrderTransaction(restaurantId, (db) =>
      moveProduct(db, productId, input)
    ),
  updateAvailability: async (restaurantId, productId, isAvailable) => {
    const db = getRestaurantDb(restaurantId);
    return db.product.update({
      where: { id: productId },
      data: { isAvailable },
      select: productAvailabilitySelect,
    });
  },
  delete: async (restaurantId, productId) => {
    const db = getRestaurantDb(restaurantId);
    return db.product.delete({
      where: { id: productId },
      select: {
        ...productDetailsSelect,
        imageKey: true,
        retiredImageKeys: true,
      },
    });
  },
};
