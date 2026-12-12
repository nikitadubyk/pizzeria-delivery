import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import {
  validateRequestData,
  validateRequestBody,
} from "@/app/api/common/validate-request";
import { toProductAvailabilityDto } from "@/app/api/products/product.mapper";
import { productService } from "@/app/api/products/product.service";
import {
  productPathParamsSchema,
  updateProductAvailabilityRequestSchema,
} from "@/app/api/products/product.validation";

export const PATCH = restaurantHandler(
  P.STOP_LIST_MANAGE,
  "Не удалось изменить видимость продукта",
  async (
    identity,
    request,
    { params }: RouteContext<"/api/admin/products/[productId]/availability">
  ) => {
    const { productId } = await validateRequestData(
      await params,
      productPathParamsSchema
    );
    const input = await validateRequestBody(
      request,
      updateProductAvailabilityRequestSchema
    );
    return toProductAvailabilityDto(
      await productService.updateAvailability(
        identity.restaurant.id,
        productId,
        input.isAvailable
      )
    );
  }
);
