import { restaurantAuth } from "@/app/api/admin/auth.service";
import {
  restaurantLoginQuerySchema,
  restaurantLoginSchema,
} from "@/app/api/admin/auth.validation";
import { apiHandler } from "@/app/api/common/api-handler";
import {
  validateSearchParams,
  validateRequestBody,
} from "@/app/api/common/validate-request";

export const POST = apiHandler("Не удалось выполнить вход", async (request) => {
  const { slug } = await validateSearchParams(
    request,
    restaurantLoginQuerySchema
  );
  const input = await validateRequestBody(request, restaurantLoginSchema);
  return { accessToken: await restaurantAuth.login(slug, input) };
});
