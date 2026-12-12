import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import { HttpStatus } from "@/app/api/common/api-response";
import { mapPage } from "@/app/api/common/list-query";
import {
  validateSearchParams,
  validateRequestBody,
} from "@/app/api/common/validate-request";
import { toIngredientDto } from "@/app/api/ingredients/ingredient.mapper";
import { ingredientService } from "@/app/api/ingredients/ingredient.service";
import {
  ingredientListQuerySchema,
  createIngredientRequestSchema,
} from "@/app/api/ingredients/ingredient.validation";

export const GET = restaurantHandler(
  P.MENU_READ,
  "Не удалось получить ингредиенты",
  async (identity, request) => {
    const query = await validateSearchParams(
      request,
      ingredientListQuerySchema
    );
    const page = await ingredientService.getPage(identity.restaurant.id, query);
    return mapPage(page, query, toIngredientDto);
  }
);

export const POST = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось создать ингредиент",
  async (identity, request) => {
    const input = await validateRequestBody(
      request,
      createIngredientRequestSchema
    );
    return toIngredientDto(
      await ingredientService.create(identity.restaurant.id, input)
    );
  },
  HttpStatus.CREATED
);
