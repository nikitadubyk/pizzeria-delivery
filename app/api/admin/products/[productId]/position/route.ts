import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import {
  validateRequestData,
  validateRequestBody,
} from "@/app/api/common/validate-request";
import { productService } from "@/app/api/products/product.service";
import {
  productPathParamsSchema,
  moveProductRequestSchema,
} from "@/app/api/products/product.validation";

export const PATCH = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось переместить продукт",
  async (
    identity,
    request,
    { params }: RouteContext<"/api/admin/products/[productId]/position">
  ) => {
    const { productId } = await validateRequestData(
      await params,
      productPathParamsSchema
    );
    const input = await validateRequestBody(request, moveProductRequestSchema);
    await productService.move(identity.restaurant.id, productId, input);
    return null;
  }
);
