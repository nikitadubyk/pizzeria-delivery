import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import {
  validateRequestData,
  validateRequestBody,
} from "@/app/api/common/validate-request";
import { toEmployeeDto } from "@/app/api/users/user.mapper";
import { userService } from "@/app/api/users/user.service";
import {
  employeePathParamsSchema,
  updateEmployeeRequestSchema,
} from "@/app/api/users/user.validation";

export const GET = restaurantHandler(
  P.EMPLOYEES_READ,
  "Не удалось получить сотрудника",
  async (
    identity,
    _request,
    { params }: RouteContext<"/api/admin/employees/[employeeId]">
  ) => {
    const { employeeId } = await validateRequestData(
      await params,
      employeePathParamsSchema
    );
    return toEmployeeDto(
      await userService.getEmployeeById(identity.restaurant.id, employeeId)
    );
  }
);

export const PATCH = restaurantHandler(
  P.EMPLOYEES_MANAGE,
  "Не удалось обновить сотрудника",
  async (
    identity,
    request,
    { params }: RouteContext<"/api/admin/employees/[employeeId]">
  ) => {
    const { employeeId } = await validateRequestData(
      await params,
      employeePathParamsSchema
    );
    const input = await validateRequestBody(
      request,
      updateEmployeeRequestSchema
    );
    return toEmployeeDto(
      await userService.updateEmployee(
        identity.restaurant.id,
        employeeId,
        input
      )
    );
  }
);
