import type { ProductMoveRequest, ProductPathParams } from "@/api-contracts";
import { ApiResponse } from "@/app/api/common/api-response";
import {
  validateRequestBody,
  validateRouteParams,
} from "@/app/api/common/validate-request";
import { productService } from "@/app/api/products/product.service";
import {
  moveProductRequestSchema,
  productPathParamsSchema,
} from "@/app/api/products/product.validation";
import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";

import { requireRestaurantPermission } from "../../../require-permission";

export const PATCH = async (
  request: Request,
  { params }: { params: Promise<ProductPathParams> }
): Promise<Response> => {
  try {
    const [identity, { productId }, input] = await Promise.all([
      requireRestaurantPermission(request, P.MENU_MANAGE),
      params.then((value) =>
        validateRouteParams<ProductPathParams>(value, productPathParamsSchema)
      ),
      validateRequestBody<ProductMoveRequest>(
        request,
        moveProductRequestSchema
      ),
    ]);

    await productService.move(identity.restaurant.id, productId, input);
    return ApiResponse.success(null);
  } catch (error) {
    return ApiResponse.fromError(error, "Не удалось переместить продукт");
  }
};
