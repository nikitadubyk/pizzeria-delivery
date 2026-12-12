import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import { toCategoryDto } from "@/app/api/categories/category.mapper";
import { categoryService } from "@/app/api/categories/category.service";
import {
  categoryPathParamsSchema,
  updateCategoryRequestSchema,
} from "@/app/api/categories/category.validation";
import {
  validateRequestData,
  validateRequestBody,
} from "@/app/api/common/validate-request";

export const GET = restaurantHandler(
  P.MENU_READ,
  "Не удалось получить категорию",
  async (
    identity,
    _request,
    { params }: RouteContext<"/api/admin/categories/[categoryId]">
  ) => {
    const { categoryId } = await validateRequestData(
      await params,
      categoryPathParamsSchema
    );
    return toCategoryDto(
      await categoryService.getById(identity.restaurant.id, categoryId)
    );
  }
);

export const PATCH = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось обновить категорию",
  async (
    identity,
    request,
    { params }: RouteContext<"/api/admin/categories/[categoryId]">
  ) => {
    const { categoryId } = await validateRequestData(
      await params,
      categoryPathParamsSchema
    );
    const input = await validateRequestBody(
      request,
      updateCategoryRequestSchema
    );
    return toCategoryDto(
      await categoryService.update(identity.restaurant.id, categoryId, input)
    );
  }
);

export const DELETE = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось удалить категорию",
  async (
    identity,
    _request,
    { params }: RouteContext<"/api/admin/categories/[categoryId]">
  ) => {
    const { categoryId } = await validateRequestData(
      await params,
      categoryPathParamsSchema
    );
    return toCategoryDto(
      await categoryService.delete(identity.restaurant.id, categoryId)
    );
  }
);
