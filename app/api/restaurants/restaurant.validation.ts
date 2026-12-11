import {
  RESTAURANT_LIST_DEFAULT_LIMIT,
  RESTAURANT_LIST_MAX_LIMIT,
  RESTAURANT_NAME_MAX_LENGTH,
  RESTAURANT_STATUSES,
} from "@/api-contracts";
import { createSearchPaginationSchema } from "@/app/api/common/list-query";
import { restaurantSlugSchema } from "@/lib/validation/restaurant-slug";
import * as yup from "yup";

const nameSchema = yup
  .string()
  .trim()
  .max(
    RESTAURANT_NAME_MAX_LENGTH,
    `Название ресторана не должно превышать ${RESTAURANT_NAME_MAX_LENGTH} символов`
  )
  .required("Название ресторана обязательно");

const statusSchema = yup
  .mixed<(typeof RESTAURANT_STATUSES)[number]>()
  .oneOf(RESTAURANT_STATUSES, "Некорректный статус ресторана");

export const restaurantListQuerySchema = createSearchPaginationSchema({
  defaultLimit: RESTAURANT_LIST_DEFAULT_LIMIT,
  maxLimit: RESTAURANT_LIST_MAX_LIMIT,
});

export const restaurantPathParamsSchema = yup.object({
  restaurantId: yup
    .string()
    .trim()
    .required("Идентификатор ресторана обязателен"),
});

export const createRestaurantRequestSchema = yup.object({
  name: nameSchema,
  slug: restaurantSlugSchema,
  status: statusSchema.optional(),
});

export const updateRestaurantRequestSchema = yup
  .object({
    name: nameSchema.optional(),
    slug: restaurantSlugSchema.optional(),
    status: statusSchema.optional(),
  })
  .test(
    "at-least-one-field",
    "Передайте хотя бы одно поле для обновления",
    (value) =>
      value.name !== undefined ||
      value.slug !== undefined ||
      value.status !== undefined
  );
