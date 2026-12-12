import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import { toCategoryDto } from "@/app/api/categories/category.mapper";
import { categoryService } from "@/app/api/categories/category.service";
import {
  categoryListQuerySchema,
  createCategoryRequestSchema,
} from "@/app/api/categories/category.validation";
import { HttpStatus } from "@/app/api/common/api-response";
import { mapPage } from "@/app/api/common/list-query";
import {
  validateSearchParams,
  validateRequestBody,
} from "@/app/api/common/validate-request";

export const GET = restaurantHandler(
  P.MENU_READ,
  "Не удалось получить категории",
  async (identity, request) => {
    const query = await validateSearchParams(request, categoryListQuerySchema);
    const page = await categoryService.getPage(identity.restaurant.id, query);
    return mapPage(page, query, toCategoryDto);
  }
);

export const POST = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось создать категорию",
  async (identity, request) => {
    const input = await validateRequestBody(
      request,
      createCategoryRequestSchema
    );
    return toCategoryDto(
      await categoryService.create(identity.restaurant.id, input)
    );
  },
  HttpStatus.CREATED
);
