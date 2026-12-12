import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { toAddonDto } from "@/app/api/addons/addon.mapper";
import { addonService } from "@/app/api/addons/addon.service";
import {
  addonPathParamsSchema,
  updateAddonRequestSchema,
} from "@/app/api/addons/addon.validation";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import {
  validateRequestData,
  validateRequestBody,
} from "@/app/api/common/validate-request";

export const GET = restaurantHandler(
  P.MENU_READ,
  "Не удалось получить добавку",
  async (
    identity,
    _request,
    { params }: RouteContext<"/api/admin/addons/[addonId]">
  ) => {
    const { addonId } = await validateRequestData(
      await params,
      addonPathParamsSchema
    );
    return toAddonDto(
      await addonService.getById(identity.restaurant.id, addonId)
    );
  }
);

export const PATCH = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось обновить добавку",
  async (
    identity,
    request,
    { params }: RouteContext<"/api/admin/addons/[addonId]">
  ) => {
    const { addonId } = await validateRequestData(
      await params,
      addonPathParamsSchema
    );
    const input = await validateRequestBody(request, updateAddonRequestSchema);
    return toAddonDto(
      await addonService.update(identity.restaurant.id, addonId, input)
    );
  }
);

export const DELETE = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось удалить добавку",
  async (
    identity,
    _request,
    { params }: RouteContext<"/api/admin/addons/[addonId]">
  ) => {
    const { addonId } = await validateRequestData(
      await params,
      addonPathParamsSchema
    );
    return toAddonDto(
      await addonService.delete(identity.restaurant.id, addonId)
    );
  }
);
