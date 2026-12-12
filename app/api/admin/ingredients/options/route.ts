import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import { ingredientService } from "@/app/api/ingredients/ingredient.service";

export const GET = restaurantHandler(
  P.MENU_READ,
  "Не удалось получить ингредиенты",
  async (identity) => {
    return ingredientService.getOptions(identity.restaurant.id);
  }
);
