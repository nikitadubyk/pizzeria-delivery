import { getOffsetPagination, readPage } from "@/app/api/common/list-query";
import type { Prisma } from "@/app/generated/prisma/client";
import type {
  RestaurantDeletion,
  RestaurantRepository,
} from "@/app/api/restaurants/types";
import { imageKeys } from "@/lib/images/image-service";
import { restaurantSelect } from "./restaurant.projection";

export const restaurantRepository: RestaurantRepository = {
  findPage: async (db, { page, limit, search }) => {
    const where: Prisma.RestaurantWhereInput = search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { slug: { contains: search, mode: "insensitive" } },
          ],
        }
      : {};
    return readPage(
      db,
      db.restaurant.findMany({
        select: restaurantSelect,
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        ...getOffsetPagination({ page, limit }),
      }),
      db.restaurant.count({ where })
    );
  },
  findById: async (db, restaurantId) => {
    return db.restaurant.findUnique({
      where: { id: restaurantId },
      select: restaurantSelect,
    });
  },
  create: async (db, data) => {
    return db.restaurant.create({ data, select: restaurantSelect });
  },
  update: async (db, restaurantId, data) => {
    return db.restaurant.update({
      where: { id: restaurantId },
      data,
      select: restaurantSelect,
    });
  },
  delete: async (db, restaurantId) => {
    return db.$transaction(async (transaction): Promise<RestaurantDeletion> => {
      // Lock rows against concurrent upload callbacks and collect every stored key.
      const lockImages = {
        where: { restaurantId },
        data: { imageRevision: { increment: 1 } },
        select: { imageKey: true, retiredImageKeys: true },
      } as const;
      const products =
        await transaction.product.updateManyAndReturn(lockImages);
      const addons = await transaction.addon.updateManyAndReturn(lockImages);
      await transaction.product.deleteMany({ where: { restaurantId } });
      const restaurant = await transaction.restaurant.delete({
        where: { id: restaurantId },
        select: restaurantSelect,
      });

      return {
        restaurant,
        imageKeys: [...products, ...addons].flatMap(imageKeys),
      };
    });
  },
};
