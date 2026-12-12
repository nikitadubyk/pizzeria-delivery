import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";

export const GET = restaurantHandler(
  P.ADMIN_ACCESS,
  "Не удалось проверить сессию",
  async (identity) => {
    return identity;
  }
);
