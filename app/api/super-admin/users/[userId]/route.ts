import {
  validateRequestData,
  validateRequestBody,
} from "@/app/api/common/validate-request";
import { superAdminHandler } from "@/app/api/super-admin/auth";
import { toRestaurantUserDto } from "@/app/api/users/user.mapper";
import { userService } from "@/app/api/users/user.service";
import {
  restaurantUserPathParamsSchema,
  updateRestaurantUserRequestSchema,
} from "@/app/api/users/user.validation";

export const GET = superAdminHandler(
  "Не удалось получить пользователя",
  async (
    db,
    _request,
    { params }: RouteContext<"/api/super-admin/users/[userId]">
  ) => {
    const { userId } = await validateRequestData(
      await params,
      restaurantUserPathParamsSchema
    );
    return toRestaurantUserDto(
      await userService.getRestaurantUserById(db, userId)
    );
  }
);

export const PATCH = superAdminHandler(
  "Не удалось обновить пользователя",
  async (
    db,
    request,
    { params }: RouteContext<"/api/super-admin/users/[userId]">
  ) => {
    const { userId } = await validateRequestData(
      await params,
      restaurantUserPathParamsSchema
    );
    const input = await validateRequestBody(
      request,
      updateRestaurantUserRequestSchema
    );
    return toRestaurantUserDto(
      await userService.updateRestaurantUser(db, userId, input)
    );
  }
);

export const DELETE = superAdminHandler(
  "Не удалось удалить пользователя",
  async (
    db,
    _request,
    { params }: RouteContext<"/api/super-admin/users/[userId]">
  ) => {
    const { userId } = await validateRequestData(
      await params,
      restaurantUserPathParamsSchema
    );
    return toRestaurantUserDto(
      await userService.deleteRestaurantUser(db, userId)
    );
  }
);
