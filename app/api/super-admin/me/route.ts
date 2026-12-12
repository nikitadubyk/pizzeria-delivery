import { getBearerToken } from "@/lib/auth/bearer-token";
import { apiHandler } from "@/app/api/common/api-handler";
import { userService } from "@/app/api/users/user.service";

export const GET = apiHandler(
  "Не удалось проверить авторизацию",
  async (request) => {
    return userService.getCurrentSuperAdmin(await getBearerToken(request));
  }
);
