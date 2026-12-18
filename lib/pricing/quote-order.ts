import * as yup from "yup";
import { PRODUCT_ADDONS_MAX_COUNT } from "@/api-contracts/products";
import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import { validateRequestData } from "@/app/api/common/validate-request";
import { requiredIdSchema } from "@/app/api/common/validation";
import type { RestaurantDb } from "@/lib/prisma";
import { formatVariantLabel } from "@/lib/product-storefront";
import { hasUniqueIds } from "@/lib/validation/catalog";
import {
  findPricingRestaurant,
  findOrderProducts,
  type PricingRestaurant,
} from "./quote.repository";
import {
  calculateOrderTotal,
  calculateProductLine,
  type CartLine,
  type OrderTotal,
} from "./index";

export const orderQuantitySchema = yup
  .number()
  .integer()
  .min(1)
  .max(Number.MAX_SAFE_INTEGER)
  .required();
export const orderAddonIdsSchema = yup
  .array()
  .of(requiredIdSchema("Укажите добавку").max(128))
  .max(PRODUCT_ADDONS_MAX_COUNT)
  .test("unique", "Добавки не должны повторяться", hasUniqueIds)
  .default([]);

export const lineSchema = yup.object({
  productId: requiredIdSchema("Укажите продукт").max(128),
  variantId: requiredIdSchema("Укажите вариант").max(128),
  quantity: orderQuantitySchema,
  addonIds: orderAddonIdsSchema,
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
export type QuotedLine = Required<OrderSelection> &
  CartLine & {
    index: number;
    name: string;
    imageUrl: string | null;
    variantLabel: string;
    addonNames: string[];
    lineTotal: number;
    discount: number;
  };

export type OrderQuote = OrderTotal & {
  lines: QuotedLine[];
  originalSubtotal: number;
  discount: number;
  count: number;
};

export function throwUnavailableSelection(): never {
  throw new ApiError(
    "Состав меню изменился. Проверьте корзину",
    HttpStatus.CONFLICT
  );
}

// The restaurant comes from the resolved storefront. Ignore client-supplied prices.
export async function quoteOrder(
  tenant: string | PricingRestaurant,
  input: readonly OrderSelection[],
  mode: "order" | "cart" = "order",
  db?: Pick<RestaurantDb, "product">
): Promise<OrderQuote> {
  const selections = await validateRequestData(input, cartSchema);
  const restaurant =
    typeof tenant === "string" ? await findPricingRestaurant(tenant) : tenant;
  if (restaurant?.status !== "ACTIVE") throwUnavailableSelection();
  const rows = await findOrderProducts(restaurant.id, selections, db);
  return quoteMenu(restaurant, selections, rows, mode);
}

export function quoteMenu(
  restaurant: PricingRestaurant,
  selections: readonly Required<OrderSelection>[],
  rows: Awaited<ReturnType<typeof findOrderProducts>>,
  mode: "order" | "cart"
): OrderQuote {
  const products = new Map(rows.map((product) => [product.id, product]));
  try {
    const lines: QuotedLine[] = [];
    for (const [index, selection] of selections.entries()) {
      const product = products.get(selection.productId);
      const variant = product?.variants.find(
        (v) => v.id === selection.variantId
      );
      const addons = product?.addons
        .map(({ addon }) => addon)
        .filter((addon) => selection.addonIds.includes(addon.id));
      if (
        !product ||
        !variant ||
        !addons ||
        addons.length !== selection.addonIds.length
      ) {
        if (mode === "cart") continue;
        throwUnavailableSelection();
      }
      lines.push({
        ...selection,
        index,
        name: product.name,
        imageUrl: product.imageUrl,
        variantLabel: formatVariantLabel(variant),
        addonNames: addons.map((addon) => addon.name),
        ...calculateProductLine(
          variant.price,
          product.discountPercent,
          addons,
          selection.quantity
        ),
      });
    }
    const totals = calculateOrderTotal(
      lines,
      lines.length ? restaurant.deliveryPrice : 0
    );
    const discount = lines.reduce((sum, line) => sum + line.discount, 0);
    const originalSubtotal = totals.subtotal + discount;
    const count = lines.reduce((sum, line) => sum + line.quantity, 0);
    if (!Number.isSafeInteger(originalSubtotal) || !Number.isSafeInteger(count))
      throw new RangeError("Слишком большой заказ");
    return { ...totals, lines, discount, originalSubtotal, count };
  } catch (error) {
    if (error instanceof RangeError)
      throw new ApiError(error.message, HttpStatus.BAD_REQUEST);
    throw error;
  }
}
