import { removeImageRequestSchema } from "@/app/api/common/validation";
import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { toAddonDto } from "@/app/api/addons/addon.mapper";
import { addonService } from "@/app/api/addons/addon.service";
import { addonPathParamsSchema } from "@/app/api/addons/addon.validation";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import {
  validateRequestData,
  validateSearchParams,
} from "@/app/api/common/validate-request";

export const DELETE = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось удалить изображение добавки",
  async (
    identity,
    request,
    { params }: RouteContext<"/api/admin/addons/[addonId]/image">
  ) => {
    const { addonId } = await validateRequestData(
      await params,
      addonPathParamsSchema
    );
    const input = await validateSearchParams(request, removeImageRequestSchema);
    return toAddonDto(
      await addonService.images.removeImage(
        identity.restaurant.id,
        addonId,
        input.imageRevision
      )
    );
  }
);
