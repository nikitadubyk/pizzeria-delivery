import {
  getOffsetPagination,
  readPage,
  nameFilter,
} from "@/app/api/common/list-query";
import { getRestaurantDb } from "@/lib/prisma";
import type { IngredientRepository } from "./types";

export const ingredientRepository: IngredientRepository = {
  findPage: async (restaurantId, { page, limit, search }) => {
    const db = getRestaurantDb(restaurantId);
    const where = nameFilter(search);
    return readPage(
      db,
      db.ingredient.findMany({
        where,
        orderBy: [{ name: "asc" }, { id: "asc" }],
        ...getOffsetPagination({ page, limit }),
      }),
      db.ingredient.count({ where })
    );
  },
  findOptions: async (restaurantId) => {
    const db = getRestaurantDb(restaurantId);
    return db.ingredient.findMany({
      select: { id: true, name: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });
  },
  findById: async (restaurantId, ingredientId) => {
    const db = getRestaurantDb(restaurantId);
    return db.ingredient.findUnique({ where: { id: ingredientId } });
  },
  create: async (restaurantId, data) => {
    const db = getRestaurantDb(restaurantId);
    return db.ingredient.create({ data: { ...data, restaurantId } });
  },
  update: async (restaurantId, ingredientId, data) => {
    const db = getRestaurantDb(restaurantId);
    return db.ingredient.update({ where: { id: ingredientId }, data });
  },
  delete: async (restaurantId, ingredientId) => {
    const db = getRestaurantDb(restaurantId);
    return db.ingredient.delete({ where: { id: ingredientId } });
  },
};
