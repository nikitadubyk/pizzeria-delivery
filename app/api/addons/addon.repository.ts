import { imageWrites } from "@/lib/images/image-repository";
import {
  getOffsetPagination,
  readPage,
  nameFilter,
} from "@/app/api/common/list-query";
import type { Addon } from "@/app/generated/prisma/client";
import { getRestaurantDb } from "@/lib/prisma";
import type { AddonRepository } from "./types";

export const addonRepository: AddonRepository = {
  findPage: async (restaurantId, { page, limit, search }) => {
    const db = getRestaurantDb(restaurantId);
    const where = nameFilter(search);
    return readPage(
      db,
      db.addon.findMany({
        where,
        orderBy: [{ name: "asc" }, { id: "asc" }],
        ...getOffsetPagination({ page, limit }),
      }),
      db.addon.count({ where })
    );
  },
  findOptions: (restaurantId) =>
    getRestaurantDb(restaurantId).addon.findMany({
      select: { id: true, name: true, price: true, isAvailable: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    }),
  findById: (restaurantId, addonId) =>
    getRestaurantDb(restaurantId).addon.findUnique({ where: { id: addonId } }),
  create: (restaurantId, data) =>
    getRestaurantDb(restaurantId).addon.create({
      data: { ...data, restaurantId },
    }),
  update: (restaurantId, addonId, data) =>
    getRestaurantDb(restaurantId).addon.update({
      where: { id: addonId },
      data,
    }),
  ...imageWrites<Addon>({
    update: (restaurantId, args) =>
      getRestaurantDb(restaurantId).addon.update(args),
    updateManyAndReturn: (restaurantId, args) =>
      getRestaurantDb(restaurantId).addon.updateManyAndReturn(args),
    updateMany: (restaurantId, args) =>
      getRestaurantDb(restaurantId).addon.updateMany(args),
  }),
  updateAvailability: (restaurantId, addonId, isAvailable) =>
    getRestaurantDb(restaurantId).addon.update({
      where: { id: addonId },
      data: { isAvailable },
    }),
  delete: (restaurantId, addonId) =>
    getRestaurantDb(restaurantId).addon.delete({ where: { id: addonId } }),
};
