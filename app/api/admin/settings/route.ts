import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import { validateRequestBody } from "@/app/api/common/validate-request";
import { restaurantSettingsService } from "@/app/api/settings/restaurant-settings.service";
import { updateRestaurantSettingsRequestSchema } from "@/app/api/settings/restaurant-settings.validation";

export const GET = restaurantHandler(
  P.SETTINGS_MANAGE,
  "Не удалось получить настройки",
  async (identity) => {
    return restaurantSettingsService.get(identity.restaurant.id);
  }
);

export const PATCH = restaurantHandler(
  P.SETTINGS_MANAGE,
  "Не удалось обновить настройки",
  async (identity, request) => {
    const input = await validateRequestBody(
      request,
      updateRestaurantSettingsRequestSchema
    );
    return restaurantSettingsService.update(identity.restaurant.id, input);
  }
);
