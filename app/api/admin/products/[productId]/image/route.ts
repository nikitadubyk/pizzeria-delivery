import { removeImageRequestSchema } from "@/app/api/common/validation";
import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { toProductImageDto } from "@/app/api/products/product.mapper";
import { productService } from "@/app/api/products/product.service";
import { productPathParamsSchema } from "@/app/api/products/product.validation";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import {
  validateRequestData,
  validateSearchParams,
} from "@/app/api/common/validate-request";

export const DELETE = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось удалить изображение продукта",
  async (
    identity,
    request,
    { params }: RouteContext<"/api/admin/products/[productId]/image">
  ) => {
    const { productId } = await validateRequestData(
      await params,
      productPathParamsSchema
    );
    const input = await validateSearchParams(request, removeImageRequestSchema);
    return toProductImageDto(
      await productService.images.removeImage(
        identity.restaurant.id,
        productId,
        input.imageRevision
      )
    );
  }
);
