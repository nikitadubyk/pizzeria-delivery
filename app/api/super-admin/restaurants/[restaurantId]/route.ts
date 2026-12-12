import {
  validateRequestData,
  validateRequestBody,
} from "@/app/api/common/validate-request";
import { toRestaurantDto } from "@/app/api/restaurants/restaurant.mapper";
import { restaurantService } from "@/app/api/restaurants/restaurant.service";
import {
  restaurantPathParamsSchema,
  updateRestaurantRequestSchema,
} from "@/app/api/restaurants/restaurant.validation";
import { superAdminHandler } from "@/app/api/super-admin/auth";

export const GET = superAdminHandler(
  "Не удалось получить ресторан",
  async (
    db,
    _request,
    { params }: RouteContext<"/api/super-admin/restaurants/[restaurantId]">
  ) => {
    const { restaurantId } = await validateRequestData(
      await params,
      restaurantPathParamsSchema
    );
    return toRestaurantDto(await restaurantService.getById(db, restaurantId));
  }
);

export const PATCH = superAdminHandler(
  "Не удалось обновить ресторан",
  async (
    db,
    request,
    { params }: RouteContext<"/api/super-admin/restaurants/[restaurantId]">
  ) => {
    const { restaurantId } = await validateRequestData(
      await params,
      restaurantPathParamsSchema
    );
    const input = await validateRequestBody(
      request,
      updateRestaurantRequestSchema
    );
    return toRestaurantDto(
      await restaurantService.update(db, restaurantId, input)
    );
  }
);

export const DELETE = superAdminHandler(
  "Не удалось удалить ресторан",
  async (
    db,
    _request,
    { params }: RouteContext<"/api/super-admin/restaurants/[restaurantId]">
  ) => {
    const { restaurantId } = await validateRequestData(
      await params,
      restaurantPathParamsSchema
    );
    return toRestaurantDto(await restaurantService.delete(db, restaurantId));
  }
);
