import { apiHandler } from "@/app/api/common/api-handler";
import { validateRequestBody } from "@/app/api/common/validate-request";
import { userService } from "@/app/api/users/user.service";
import { superAdminLoginRequestSchema } from "@/app/api/users/user.validation";

export const POST = apiHandler("Не удалось выполнить вход", async (request) => {
  const input = await validateRequestBody(
    request,
    superAdminLoginRequestSchema
  );
  return userService.login(input);
});
