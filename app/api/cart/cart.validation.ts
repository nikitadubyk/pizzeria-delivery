import * as yup from "yup";
import { MAX_CART_LINES, MAX_QUANTITY } from "@/api-contracts/cart";
import {
  lineSchema,
  orderQuantitySchema,
  orderAddonIdsSchema,
} from "@/lib/pricing/quote-order";
import { selectionKey } from "@/lib/cart";
import { restaurantSlugSchema } from "@/lib/validation/restaurant-slug";
import { patchSchema } from "../common/validation";

export const cartSlugSchema = restaurantSlugSchema.strict();
const id = yup.string().uuid().required();
export const selectionSchema = lineSchema
  .shape({
    quantity: orderQuantitySchema.max(MAX_QUANTITY),
    addonIds: orderAddonIdsSchema.required(),
  })
  .strict()
  .exact("Допустимы только товар, вариант, добавки и количество")
  .required();

const items = yup
  .array()
  .of(selectionSchema.shape({ id }))
  .max(MAX_CART_LINES)
  .test("unique-lines", "Позиции не должны повторяться", (entries) => {
    if (!entries) return true;
    const ids = new Set<string>();
    const selections = new Set<string>();
    for (const entry of entries) {
      if (
        !entry ||
        !Array.isArray(entry.addonIds) ||
        !entry.addonIds.every((value) => typeof value === "string")
      )
        continue;
      const key = selectionKey(entry);
      if (ids.has(entry.id) || selections.has(key)) return false;
      ids.add(entry.id);
      selections.add(key);
    }
    return true;
  })
  .required();
export const refreshSchema = yup.object({ items }).strict().exact().required();
export const addSchema = selectionSchema.shape({ items });
export const editSchema = patchSchema(selectionSchema.omit(["productId"]))
  .shape({ items, id })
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
    items,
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
