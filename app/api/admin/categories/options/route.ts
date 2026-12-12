import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import { categoryService } from "@/app/api/categories/category.service";

export const GET = restaurantHandler(
  P.MENU_READ,
  "Не удалось получить категории",
  async (identity) => {
    return categoryService.getOptions(identity.restaurant.id);
  }
);
