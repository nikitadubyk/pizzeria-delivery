import { HttpStatus } from "@/app/api/common/api-response";
import { mapPage } from "@/app/api/common/list-query";
import {
  validateSearchParams,
  validateRequestBody,
} from "@/app/api/common/validate-request";
import { superAdminHandler } from "@/app/api/super-admin/auth";
import { toRestaurantUserDto } from "@/app/api/users/user.mapper";
import { userService } from "@/app/api/users/user.service";
import {
  restaurantUserListQuerySchema,
  createRestaurantUserRequestSchema,
} from "@/app/api/users/user.validation";

export const GET = superAdminHandler(
  "Не удалось получить пользователей",
  async (db, request) => {
    const query = await validateSearchParams(
      request,
      restaurantUserListQuerySchema
    );
    const page = await userService.getRestaurantUserPage(db, query);
    return mapPage(page, query, toRestaurantUserDto);
  }
);

export const POST = superAdminHandler(
  "Не удалось создать пользователя",
  async (db, request) => {
    const input = await validateRequestBody(
      request,
      createRestaurantUserRequestSchema
    );
    return toRestaurantUserDto(
      await userService.createRestaurantUser(db, input)
    );
  },
  HttpStatus.CREATED
);
