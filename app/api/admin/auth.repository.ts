import {
  findRestaurantUsersForLogin,
  getRestaurantDb,
  restaurantIdentitySelect,
} from "@/lib/prisma";
import type { RestaurantAuthRepository } from "./auth.types";

export const restaurantAuthRepository: RestaurantAuthRepository = {
  findCandidates: findRestaurantUsersForLogin,
  findUser: (restaurantId, id) =>
    getRestaurantDb(restaurantId).user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        role: true,
        restaurantId: true,
        isActive: true,
        authVersion: true,
        restaurant: { select: restaurantIdentitySelect },
      },
    }),
};
