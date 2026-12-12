import { apiHandler } from "@/app/api/common/api-handler";
import { validateRequestBody } from "@/app/api/common/validate-request";
import { userService } from "@/app/api/users/user.service";
import { superAdminRefreshRequestSchema } from "@/app/api/users/user.validation";

export const POST = apiHandler("Не удалось обновить токен", async (request) => {
  const input = await validateRequestBody(
    request,
    superAdminRefreshRequestSchema
  );
  return userService.refresh(input);
});
