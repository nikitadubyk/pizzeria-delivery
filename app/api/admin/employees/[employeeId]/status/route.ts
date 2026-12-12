import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { assertRestaurantPermission } from "@/app/api/admin/auth.service";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import {
  validateRequestData,
  validateRequestBody,
} from "@/app/api/common/validate-request";
import { toEmployeeDto } from "@/app/api/users/user.mapper";
import { userService } from "@/app/api/users/user.service";
import {
  employeePathParamsSchema,
  updateEmployeeStatusRequestSchema,
} from "@/app/api/users/user.validation";

export const PATCH = restaurantHandler(
  P.EMPLOYEES_READ,
  "Не удалось изменить доступ сотрудника",
  async (
    identity,
    request,
    { params }: RouteContext<"/api/admin/employees/[employeeId]/status">
  ) => {
    const { employeeId } = await validateRequestData(
      await params,
      employeePathParamsSchema
    );
    const input = await validateRequestBody(
      request,
      updateEmployeeStatusRequestSchema
    );
    assertRestaurantPermission(
      identity,
      input.isActive ? P.EMPLOYEES_RECOVER : P.EMPLOYEES_DISABLE
    );
    return toEmployeeDto(
      await userService.updateEmployeeStatus(
        identity.restaurant.id,
        employeeId,
        input.isActive
      )
    );
  }
);
