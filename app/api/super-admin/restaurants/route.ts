import { HttpStatus } from "@/app/api/common/api-response";
import { mapPage } from "@/app/api/common/list-query";
import {
  validateSearchParams,
  validateRequestBody,
} from "@/app/api/common/validate-request";
import { toRestaurantDto } from "@/app/api/restaurants/restaurant.mapper";
import { restaurantService } from "@/app/api/restaurants/restaurant.service";
import {
  restaurantListQuerySchema,
  createRestaurantRequestSchema,
} from "@/app/api/restaurants/restaurant.validation";
import { superAdminHandler } from "@/app/api/super-admin/auth";

export const GET = superAdminHandler(
  "Не удалось получить рестораны",
  async (db, request) => {
    const query = await validateSearchParams(
      request,
      restaurantListQuerySchema
    );
    const page = await restaurantService.getPage(db, query);
    return mapPage(page, query, toRestaurantDto);
  }
);

export const POST = superAdminHandler(
  "Не удалось создать ресторан",
  async (db, request) => {
    const input = await validateRequestBody(
      request,
      createRestaurantRequestSchema
    );
    return toRestaurantDto(await restaurantService.create(db, input));
  },
  HttpStatus.CREATED
);
