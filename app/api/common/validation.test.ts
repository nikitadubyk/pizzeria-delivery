import { createSearchPaginationSchema, MAX_LIST_OFFSET } from "./list-query";
import assert from "node:assert/strict";
import { it } from "node:test";
import { updateAddonRequestSchema } from "../addons/addon.validation";
import { updateCategoryRequestSchema } from "../categories/category.validation";
import { updateProductRequestSchema } from "../products/product.validation";
import { updateIngredientRequestSchema } from "../ingredients/ingredient.validation";
import { updateRestaurantSettingsRequestSchema } from "../settings/restaurant-settings.validation";
import { updateRestaurantRequestSchema } from "../restaurants/restaurant.validation";
import {
  updateRestaurantUserRequestSchema,
  updateEmployeeRequestSchema,
} from "../users/user.validation";
import { validateRequestData } from "./validate-request";

it("rejects empty and unknown-only PATCH bodies in every partial schema", async () => {
  for (const schema of [
    updateAddonRequestSchema,
    updateCategoryRequestSchema,
    updateProductRequestSchema,
    updateIngredientRequestSchema,
    updateRestaurantRequestSchema,
    updateRestaurantSettingsRequestSchema,
    updateRestaurantUserRequestSchema,
    updateEmployeeRequestSchema,
  ]) {
    await assert.rejects(schema.validate({}), { name: "ValidationError" });
    await assert.rejects(schema.validate({ ignored: true }), {
      name: "ValidationError",
    });
  }
});
it("keeps false, zero and nullable values while filtering protected fields", async () => {
  const values = { isAvailable: false, sortOrder: 0, description: null };
  assert.deepEqual(
    await validateRequestData(
      { ...values, restaurantId: "other", imageKey: "key" },
      updateProductRequestSchema
    ),
    values
  );
});
it("limits the offset using the actual page size", async () => {
  const schema = createSearchPaginationSchema({
    defaultLimit: 20,
    maxLimit: 100,
  });
  await schema.validate({ page: 1 + MAX_LIST_OFFSET / 100, limit: 100 });
  await assert.rejects(
    schema.validate({ page: 2 + MAX_LIST_OFFSET / 100, limit: 100 })
  );
  await assert.rejects(schema.validate({ page: Number.MAX_SAFE_INTEGER }));
});
