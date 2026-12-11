import * as yup from "yup";

import {
  RESTAURANT_SLUG_MAX_LENGTH,
  RESTAURANT_SLUG_PATTERN,
} from "@/api-contracts/restaurants";

export function isRestaurantSlug(value: string): boolean {
  return (
    value.length <= RESTAURANT_SLUG_MAX_LENGTH &&
    RESTAURANT_SLUG_PATTERN.test(value)
  );
}

export const restaurantSlugSchema = yup
  .string()
  .trim()
  .lowercase()
  .max(
    RESTAURANT_SLUG_MAX_LENGTH,
    `Slug ресторана не должен превышать ${RESTAURANT_SLUG_MAX_LENGTH} символов`
  )
  .matches(
    RESTAURANT_SLUG_PATTERN,
    "Slug должен содержать только латинские строчные буквы, цифры и одиночные дефисы"
  )
  .required("Slug ресторана обязателен");
