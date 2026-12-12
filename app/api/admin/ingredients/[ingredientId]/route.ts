import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import {
  validateRequestData,
  validateRequestBody,
} from "@/app/api/common/validate-request";
import { toIngredientDto } from "@/app/api/ingredients/ingredient.mapper";
import { ingredientService } from "@/app/api/ingredients/ingredient.service";
import {
  ingredientPathParamsSchema,
  updateIngredientRequestSchema,
} from "@/app/api/ingredients/ingredient.validation";

export const GET = restaurantHandler(
  P.MENU_READ,
  "Не удалось получить ингредиент",
  async (
    identity,
    _request,
    { params }: RouteContext<"/api/admin/ingredients/[ingredientId]">
  ) => {
    const { ingredientId } = await validateRequestData(
      await params,
      ingredientPathParamsSchema
    );
    return toIngredientDto(
      await ingredientService.getById(identity.restaurant.id, ingredientId)
    );
  }
);

export const PATCH = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось обновить ингредиент",
  async (
    identity,
    request,
    { params }: RouteContext<"/api/admin/ingredients/[ingredientId]">
  ) => {
    const { ingredientId } = await validateRequestData(
      await params,
      ingredientPathParamsSchema
    );
    const input = await validateRequestBody(
      request,
      updateIngredientRequestSchema
    );
    return toIngredientDto(
      await ingredientService.update(
        identity.restaurant.id,
        ingredientId,
        input
      )
    );
  }
);

export const DELETE = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось удалить ингредиент",
  async (
    identity,
    _request,
    { params }: RouteContext<"/api/admin/ingredients/[ingredientId]">
  ) => {
    const { ingredientId } = await validateRequestData(
      await params,
      ingredientPathParamsSchema
    );
    return toIngredientDto(
      await ingredientService.delete(identity.restaurant.id, ingredientId)
    );
  }
);
