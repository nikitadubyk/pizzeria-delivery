import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { toAddonDto } from "@/app/api/addons/addon.mapper";
import { addonService } from "@/app/api/addons/addon.service";
import {
  addonPathParamsSchema,
  updateAddonAvailabilityRequestSchema,
} from "@/app/api/addons/addon.validation";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import {
  validateRequestData,
  validateRequestBody,
} from "@/app/api/common/validate-request";

export const PATCH = restaurantHandler(
  P.STOP_LIST_MANAGE,
  "Не удалось изменить доступность добавки",
  async (
    identity,
    request,
    { params }: RouteContext<"/api/admin/addons/[addonId]/availability">
  ) => {
    const { addonId } = await validateRequestData(
      await params,
      addonPathParamsSchema
    );
    const input = await validateRequestBody(
      request,
      updateAddonAvailabilityRequestSchema
    );
    return toAddonDto(
      await addonService.updateAvailability(
        identity.restaurant.id,
        addonId,
        input.isAvailable
      )
    );
  }
);
