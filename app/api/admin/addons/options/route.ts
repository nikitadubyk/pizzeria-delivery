import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { addonService } from "@/app/api/addons/addon.service";
import { restaurantHandler } from "@/app/api/admin/require-permission";

export const GET = restaurantHandler(
  P.MENU_READ,
  "Не удалось получить добавки",
  async (identity) => {
    return addonService.getOptions(identity.restaurant.id);
  }
);
