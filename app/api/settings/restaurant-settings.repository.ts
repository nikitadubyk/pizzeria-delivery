import type {
  RestaurantSettingsDto,
  UpdateRestaurantSettingsRequest,
} from "@/api-contracts";
import type { Prisma } from "@/app/generated/prisma/client";
import { getRestaurantDb } from "@/lib/prisma";

export type RestaurantSettingsRepository = {
  find(restaurantId: string): Promise<RestaurantSettingsDto | null>;
  update(
    restaurantId: string,
    data: UpdateRestaurantSettingsRequest
  ): Promise<RestaurantSettingsDto>;
};
const restaurantSettingsSelect = {
  deliveryPrice: true,
  primaryColor: true,
} satisfies Prisma.RestaurantSelect;

export const restaurantSettingsRepository: RestaurantSettingsRepository = {
  find: async (restaurantId) => {
    const db = getRestaurantDb(restaurantId);
    return db.restaurant.findUnique({
      where: { id: restaurantId },
      select: restaurantSettingsSelect,
    });
  },
  update: async (restaurantId, data) => {
    const db = getRestaurantDb(restaurantId);
    return db.restaurant.update({
      where: { id: restaurantId },
      data,
      select: restaurantSettingsSelect,
    });
  },
};
