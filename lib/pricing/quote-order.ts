import * as yup from "yup";
import { PRODUCT_ADDONS_MAX_COUNT } from "@/api-contracts/products";
import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import { validateRequestData } from "@/app/api/common/validate-request";
import { requiredIdSchema } from "@/app/api/common/validation";
import { getRestaurantDb } from "@/lib/prisma";
import { hasUniqueIds } from "@/lib/validation/catalog";
import {
  calculateOrderTotal,
  calculateProductPrice,
  type CartLine,
  type OrderTotal,
} from "./index";

const lineSchema = yup.object({
  productId: requiredIdSchema("Укажите продукт"),
  variantId: requiredIdSchema("Укажите вариант"),
  quantity: yup
    .number()
    .integer()
    .min(1)
    .max(Number.MAX_SAFE_INTEGER)
    .required(),
  addonIds: yup
    .array()
    .of(requiredIdSchema("Укажите добавку"))
    .max(PRODUCT_ADDONS_MAX_COUNT)
    .test("unique", "Добавки не должны повторяться", hasUniqueIds)
    .default([]),
});
const cartSchema = yup
  .array()
  .of(lineSchema)
  .min(1, "Корзина пуста")
  .required();
export type OrderSelection = Omit<
  yup.InferType<typeof lineSchema>,
  "addonIds"
> & { addonIds?: string[] };
export type OrderQuote = OrderTotal & { lines: (OrderSelection & CartLine)[] };

function unavailable(): never {
  throw new ApiError(
    "Состав меню изменился. Проверьте корзину",
    HttpStatus.CONFLICT
  );
}

// The restaurant comes from the resolved storefront. Ignore client-supplied prices.
export async function quoteOrder(
  restaurantId: string,
  input: readonly OrderSelection[]
): Promise<OrderQuote> {
  const selections = await validateRequestData(input, cartSchema);
  const restaurant = await getRestaurantDb(restaurantId).restaurant.findUnique({
    where: { id: restaurantId, status: "ACTIVE" },
    select: {
      deliveryPrice: true,
      products: {
        where: {
          id: { in: [...new Set(selections.map((s) => s.productId))] },
          isAvailable: true,
          category: { isPublished: true },
        },
        select: {
          id: true,
          discountPercent: true,
          variants: {
            where: { isAvailable: true },
            select: { id: true, price: true },
          },
          addons: {
            where: { addon: { isAvailable: true } },
            select: { addon: { select: { id: true, price: true } } },
          },
        },
      },
    },
  });
  if (!restaurant) unavailable();
  const products = new Map(
    restaurant.products.map((product) => [product.id, product])
  );
  const lines = selections.map((selection) => {
    const product = products.get(selection.productId);
    if (!product) unavailable();
    const variant = product.variants.find((v) => v.id === selection.variantId);
    if (!variant) unavailable();
    const addons = selection.addonIds.map(
      (id) =>
        product.addons.find((link) => link.addon.id === id)?.addon ??
        unavailable()
    );
    return {
      ...selection,
      unitPrice: calculateProductPrice(
        variant.price,
        product.discountPercent,
        addons
      ),
    };
  });
  try {
    return { ...calculateOrderTotal(lines, restaurant.deliveryPrice), lines };
  } catch (error) {
    if (error instanceof RangeError)
      throw new ApiError(error.message, HttpStatus.BAD_REQUEST);
    throw error;
  }
}
