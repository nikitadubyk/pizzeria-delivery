import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { restaurantHandler } from "@/app/api/admin/require-permission";
import { HttpStatus } from "@/app/api/common/api-response";
import { mapPage } from "@/app/api/common/list-query";
import {
  validateSearchParams,
  validateRequestBody,
} from "@/app/api/common/validate-request";
import {
  toProductDto,
  toProductListItemDto,
} from "@/app/api/products/product.mapper";
import { productService } from "@/app/api/products/product.service";
import {
  productListQuerySchema,
  createProductRequestSchema,
} from "@/app/api/products/product.validation";

export const GET = restaurantHandler(
  P.MENU_READ,
  "Не удалось получить продукты",
  async (identity, request) => {
    const query = await validateSearchParams(request, productListQuerySchema);
    const page = await productService.getPage(identity.restaurant.id, query);
    return {
      ...mapPage(page, query, toProductListItemDto),
      pageNeighbors: page.pageNeighbors,
    };
  }
);

export const POST = restaurantHandler(
  P.MENU_MANAGE,
  "Не удалось создать продукт",
  async (identity, request) => {
    const input = await validateRequestBody(
      request,
      createProductRequestSchema
    );
    return toProductDto(
      await productService.create(identity.restaurant.id, input)
    );
  },
  HttpStatus.CREATED
);
