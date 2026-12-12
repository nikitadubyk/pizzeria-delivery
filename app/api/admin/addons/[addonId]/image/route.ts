import type {
  AddonDto,
  AddonPathParams,
  RemoveAddonImageRequest,
} from "@/api-contracts";
import { toAddonDto } from "@/app/api/addons/addon.mapper";
import { addonService } from "@/app/api/addons/addon.service";
import {
  addonPathParamsSchema,
  removeAddonImageRequestSchema,
} from "@/app/api/addons/addon.validation";
import { ApiResponse } from "@/app/api/common/api-response";
import {
  validateRequestData,
  validateRouteParams,
} from "@/app/api/common/validate-request";
import { RESTAURANT_PERMISSION } from "@/lib/auth/restaurant-permissions";

import { requireRestaurantPermission } from "../../../require-permission";

export const DELETE = async (
  request: Request,
  { params }: { params: Promise<AddonPathParams> }
) => {
  try {
    const [identity, { addonId }, { imageRevision }] = await Promise.all([
      requireRestaurantPermission(request, RESTAURANT_PERMISSION.MENU_MANAGE),
      params.then((value) =>
        validateRouteParams<AddonPathParams>(value, addonPathParamsSchema)
      ),
      validateRequestData<RemoveAddonImageRequest>(
        Object.fromEntries(new URL(request.url).searchParams),
        removeAddonImageRequestSchema
      ),
    ]);
    return ApiResponse.success<AddonDto>(
      toAddonDto(
        await addonService.removeImage(
          identity.restaurant.id,
          addonId,
          imageRevision
        )
      )
    );
  } catch (error) {
    return ApiResponse.fromError(
      error,
      "Не удалось удалить изображение добавки"
    );
  }
};
