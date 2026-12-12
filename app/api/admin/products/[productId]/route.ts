import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import {
  validateRequestData,
  validateRequestBody,
} from "@/app/api/common/validate-request";
import { toProductDto } from "@/app/api/products/product.mapper";
import { productService } from "@/app/api/products/product.service";
import {
  productPathParamsSchema,
  updateProductRequestSchema,
} from "@/app/api/products/product.validation";

export const GET = restaurantHandler(
  P.MENU_READ,
  "Не удалось получить продукт",
  async (
    identity,
    _request,
    { params }: RouteContext<"/api/admin/products/[productId]">
  ) => {
    const { productId } = await validateRequestData(
      await params,
      productPathParamsSchema
    );
    return toProductDto(
      await productService.getById(identity.restaurant.id, productId)
    );
  }
);

export const PATCH = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось обновить продукт",
  async (
    identity,
    request,
    { params }: RouteContext<"/api/admin/products/[productId]">
  ) => {
    const { productId } = await validateRequestData(
      await params,
      productPathParamsSchema
    );
    const input = await validateRequestBody(
      request,
      updateProductRequestSchema
    );
    return toProductDto(
      await productService.update(identity.restaurant.id, productId, input)
    );
  }
);

export const DELETE = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось удалить продукт",
  async (
    identity,
    _request,
    { params }: RouteContext<"/api/admin/products/[productId]">
  ) => {
    const { productId } = await validateRequestData(
      await params,
      productPathParamsSchema
    );
    return toProductDto(
      await productService.delete(identity.restaurant.id, productId)
    );
  }
);
