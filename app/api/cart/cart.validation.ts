import * as yup from "yup";
import { MAX_QUANTITY } from "@/api-contracts/cart";
import {
  lineSchema,
  orderQuantitySchema,
  orderAddonIdsSchema,
} from "@/lib/pricing/quote-order";
import { patchSchema } from "../common/validation";

const id = yup.string().uuid().required();
export const selectionSchema = lineSchema
  .shape({
    quantity: orderQuantitySchema.max(MAX_QUANTITY),
    addonIds: orderAddonIdsSchema.required(),
  })
  .strict()
  .exact("Допустимы только товар, вариант, добавки и количество")
  .required();

export const refreshSchema = yup.object({}).strict().exact().required();
export const editSchema = patchSchema(selectionSchema.omit(["productId"]))
  .shape({ id })
  .test(
    "changes",
    "Нет изменений",
    (body) =>
      body.quantity !== undefined ||
      body.variantId !== undefined ||
      body.addonIds !== undefined
  )
  .strict()
  .exact("Недопустимые поля позиции")
  .required();

export const removeSchema = yup
  .object({
    target: yup
      .mixed<"line" | "all" | "unavailable">()
      .oneOf(["line", "all", "unavailable"])
      .required(),
    id: id.optional().when("target", {
      is: "line",
      then: (schema) => schema.required(),
      otherwise: (schema) =>
        schema.test(
          "absent",
          "Не передавайте id",
          (value) => value === undefined
        ),
    }),
  })
  .strict()
  .exact("Недопустимые поля удаления")
  .required();
