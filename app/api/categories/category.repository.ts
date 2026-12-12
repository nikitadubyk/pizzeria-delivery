import {
  getOffsetPagination,
  readPage,
  nameFilter,
} from "@/app/api/common/list-query";
import type { CategoryRepository } from "@/app/api/categories/types";
import { getRestaurantDb } from "@/lib/prisma";

export const categoryRepository: CategoryRepository = {
  findPage: async (restaurantId, { page, limit, search }) => {
    const db = getRestaurantDb(restaurantId);
    const where = nameFilter(search);
    return readPage(
      db,
      db.category.findMany({
        where,
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        ...getOffsetPagination({ page, limit }),
      }),
      db.category.count({ where })
    );
  },
  findOptions: async (restaurantId) => {
    const db = getRestaurantDb(restaurantId);
    return db.category.findMany({
      select: { id: true, name: true },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    });
  },
  findById: async (restaurantId, categoryId) => {
    const db = getRestaurantDb(restaurantId);
    return db.category.findUnique({ where: { id: categoryId } });
  },
  create: async (restaurantId, data) => {
    const db = getRestaurantDb(restaurantId);
    return db.category.create({ data: { ...data, restaurantId } });
  },
  update: async (restaurantId, categoryId, data) => {
    const db = getRestaurantDb(restaurantId);
    return db.category.update({ where: { id: categoryId }, data });
  },
  updateVisibility: async (restaurantId, categoryId, isPublished) => {
    const db = getRestaurantDb(restaurantId);
    return db.category.update({
      where: { id: categoryId },
      data: { isPublished },
    });
  },
  delete: async (restaurantId, categoryId) => {
    const db = getRestaurantDb(restaurantId);
    return db.category.delete({ where: { id: categoryId } });
  },
};
