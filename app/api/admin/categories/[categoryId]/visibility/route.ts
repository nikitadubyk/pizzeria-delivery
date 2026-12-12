import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import { toCategoryDto } from "@/app/api/categories/category.mapper";
import { categoryService } from "@/app/api/categories/category.service";
import {
  categoryPathParamsSchema,
  updateCategoryVisibilityRequestSchema,
} from "@/app/api/categories/category.validation";
import {
  validateRequestData,
  validateRequestBody,
} from "@/app/api/common/validate-request";

export const PATCH = restaurantHandler(
  P.STOP_LIST_MANAGE,
  "Не удалось изменить видимость категории",
  async (
    identity,
    request,
    { params }: RouteContext<"/api/admin/categories/[categoryId]/visibility">
  ) => {
    const { categoryId } = await validateRequestData(
      await params,
      categoryPathParamsSchema
    );
    const input = await validateRequestBody(
      request,
      updateCategoryVisibilityRequestSchema
    );
    return toCategoryDto(
      await categoryService.updateVisibility(
        identity.restaurant.id,
        categoryId,
        input.isPublished
      )
    );
  }
);
