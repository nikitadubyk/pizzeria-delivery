import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { toAddonDto } from "@/app/api/addons/addon.mapper";
import { addonService } from "@/app/api/addons/addon.service";
import {
  addonListQuerySchema,
  createAddonRequestSchema,
} from "@/app/api/addons/addon.validation";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import { HttpStatus } from "@/app/api/common/api-response";
import { mapPage } from "@/app/api/common/list-query";
import {
  validateSearchParams,
  validateRequestBody,
} from "@/app/api/common/validate-request";

export const GET = restaurantHandler(
  P.MENU_READ,
  "Не удалось получить добавки",
  async (identity, request) => {
    const query = await validateSearchParams(request, addonListQuerySchema);
    const page = await addonService.getPage(identity.restaurant.id, query);
    return mapPage(page, query, toAddonDto);
  }
);

export const POST = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось создать добавку",
  async (identity, request) => {
    const input = await validateRequestBody(request, createAddonRequestSchema);
    return toAddonDto(await addonService.create(identity.restaurant.id, input));
  },
  HttpStatus.CREATED
);
