import { ApiResponse, HttpStatus } from "@/app/api/common/api-response";
import { validateRequestBody } from "@/app/api/common/validate-request";
import { isRestaurantSlug } from "@/lib/validation/restaurant-slug";
import { restaurantAuth } from "../auth.service";
import { restaurantLoginSchema } from "../auth.validation";

export async function POST(request: Request) {
  try {
    const slug = new URL(request.url).searchParams.get("slug");
    if (!slug || !isRestaurantSlug(slug)) {
      return ApiResponse.error("Укажите slug ресторана", HttpStatus.BAD_REQUEST);
    }

    const input = await validateRequestBody(request, restaurantLoginSchema);
    const accessToken = await restaurantAuth.login(slug, input);
    return Response.json(
      { accessToken },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return ApiResponse.fromError(error, "Не удалось выполнить вход");
  }
}
