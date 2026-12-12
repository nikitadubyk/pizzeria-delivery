import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import { HttpStatus } from "@/app/api/common/api-response";
import { mapPage } from "@/app/api/common/list-query";
import {
  validateSearchParams,
  validateRequestBody,
} from "@/app/api/common/validate-request";
import { toEmployeeDto } from "@/app/api/users/user.mapper";
import { userService } from "@/app/api/users/user.service";
import {
  employeeListQuerySchema,
  createEmployeeRequestSchema,
} from "@/app/api/users/user.validation";

export const GET = restaurantHandler(
  P.EMPLOYEES_READ,
  "Не удалось получить сотрудников",
  async (identity, request) => {
    const query = await validateSearchParams(request, employeeListQuerySchema);
    const page = await userService.getEmployeePage(
      identity.restaurant.id,
      query
    );
    return mapPage(page, query, toEmployeeDto);
  }
);

export const POST = restaurantHandler(
  P.EMPLOYEES_MANAGE,
  "Не удалось создать сотрудника",
  async (identity, request) => {
    const input = await validateRequestBody(
      request,
      createEmployeeRequestSchema
    );
    return toEmployeeDto(
      await userService.createEmployee(identity.restaurant.id, input)
    );
  },
  HttpStatus.CREATED
);
