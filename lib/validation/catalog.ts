import * as yup from "yup";

import {
  PRODUCT_BADGES,
  PRODUCT_DISCOUNT_PERCENT_MAX,
  type ProductBadge,
} from "@/api-contracts/products";

export const PRODUCT_VARIANTS_REQUIRED_MESSAGE =
  "Добавьте хотя бы один вариант с ценой";

export const createSortOrderSchema = (max: number, label = "Порядок") =>
  yup
    .number()
    .integer(`${label} должен быть целым числом`)
    .min(0, `${label} не должен быть отрицательным`)
    .max(max, `${label} не должен превышать ${max}`);

export const productBadgeSchema = yup
  .mixed<ProductBadge>()
  .oneOf(PRODUCT_BADGES, "Выберите допустимый бейдж")
  .nullable();

export const productDiscountPercentSchema = yup
  .number()
  .typeError("Укажите скидку в процентах")
  .integer("Скидка должна быть целым числом")
  .min(1, "Скидка должна быть не меньше 1%")
  .max(
    PRODUCT_DISCOUNT_PERCENT_MAX,
    `Скидка не может превышать ${PRODUCT_DISCOUNT_PERCENT_MAX}%`
  );

export function hasNamedProductVariants(
  variants?: readonly { name?: string | null }[]
): boolean {
  return (
    !variants ||
    variants.length <= 1 ||
    variants.every(
      (variant) =>
        typeof variant?.name === "string" && Boolean(variant.name.trim())
    )
  );
}

export function hasUniqueIds(ids?: readonly string[]): boolean {
  return !ids || new Set(ids).size === ids.length;
}
