import * as yup from "yup";

import {
  RESTAURANT_NAME_MAX_LENGTH,
  RESTAURANT_STATUSES,
  type RestaurantDto,
  type RestaurantStatus,
} from "@/api-contracts";
import { restaurantSlugSchema } from "@/lib/validation/restaurant-slug";

import type { RestaurantFormValues } from "./restaurant-form-dialog.types";

export const restaurantStatusOptions: {
  label: string;
  value: RestaurantStatus;
}[] = [
  { label: "Активен", value: "ACTIVE" },
  { label: "Приостановлен", value: "SUSPENDED" },
  { label: "В архиве", value: "ARCHIVED" },
];

export const restaurantFormValidationSchema: yup.ObjectSchema<RestaurantFormValues> =
  yup.object({
    name: yup
      .string()
      .trim()
      .max(
        RESTAURANT_NAME_MAX_LENGTH,
        `Название не должно превышать ${RESTAURANT_NAME_MAX_LENGTH} символов`
      )
      .required("Введите название ресторана"),
    slug: restaurantSlugSchema.required("Введите slug ресторана"),
    status: yup
      .mixed<RestaurantStatus>()
      .oneOf(RESTAURANT_STATUSES, "Выберите корректный статус")
      .required("Выберите статус"),
  });

export const getRestaurantFormInitialValues = (
  restaurant: RestaurantDto | null
): RestaurantFormValues => ({
  name: restaurant?.name ?? "",
  slug: restaurant?.slug ?? "",
  status: restaurant?.status ?? "ACTIVE",
});
