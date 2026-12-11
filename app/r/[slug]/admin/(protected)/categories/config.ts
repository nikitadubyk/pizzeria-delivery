import * as yup from "yup";

import {
  CATEGORY_NAME_MAX_LENGTH,
  CATEGORY_SORT_ORDER_MAX,
  type CategoryDto,
} from "@/api-contracts";
import { createSortOrderSchema } from "@/lib/validation/catalog";

import type { CategoryFormValues } from "./types";

export const getCategoryFormInitialValues = (
  category: CategoryDto | null
): CategoryFormValues => ({
  name: category?.name ?? "",
  sortOrder: category?.sortOrder ?? 0,
  isPublished: category?.isPublished ?? false,
});

export const categoryFormValidationSchema: yup.ObjectSchema<CategoryFormValues> =
  yup.object({
    name: yup
      .string()
      .trim()
      .max(
        CATEGORY_NAME_MAX_LENGTH,
        `Название не должно превышать ${CATEGORY_NAME_MAX_LENGTH} символов`
      )
      .required("Введите название категории"),
    sortOrder: createSortOrderSchema(CATEGORY_SORT_ORDER_MAX)
      .typeError("Введите целое число")
      .required("Введите порядок категории"),
    isPublished: yup.boolean().required("Укажите статус публикации"),
  });
