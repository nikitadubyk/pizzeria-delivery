import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { validateYupSchema } from "formik";

import { DELIVERY_PRICE_MAX } from "@/api-contracts";
import {
  getRestaurantSettingsRequest,
  restaurantSettingsFormValidationSchema,
} from "@/app/r/[slug]/admin/(protected)/settings/config";

import { updateRestaurantSettingsRequestSchema } from "./restaurant-settings.validation";

describe("restaurant settings request validation", () => {
  it("accepts an integer delivery price in kopecks and strips unknown fields", async () => {
    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate(
        {
          deliveryPrice: 30_000,
          restaurantId: "untrusted-restaurant-id",
        },
        { stripUnknown: true }
      ),
      { deliveryPrice: 30_000 }
    );
  });

  it("accepts free delivery", async () => {
    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate({
        deliveryPrice: 0,
      }),
      { deliveryPrice: 0 }
    );
  });

  it("rejects missing, negative, fractional, and overflowing prices", async () => {
    for (const value of [undefined, -1, 100.5, DELIVERY_PRICE_MAX + 1]) {
      await assert.rejects(
        updateRestaurantSettingsRequestSchema.validate({
          deliveryPrice: value,
        })
      );
    }
  });
});

describe("restaurant settings color validation", () => {
  it("allows clearing the color in Formik and sends null", async () => {
    const values = { deliveryPrice: 300, primaryColor: "" };

    await validateYupSchema(values, restaurantSettingsFormValidationSchema);
    assert.deepEqual(getRestaurantSettingsRequest(values), {
      deliveryPrice: 30_000,
      primaryColor: null,
    });
  });

  it("resets explicitly empty colors and preserves an omitted color", async () => {
    const values = { deliveryPrice: 30_000 };

    for (const primaryColor of [null, "", "  "]) {
      assert.deepEqual(
        await updateRestaurantSettingsRequestSchema.validate({
          ...values,
          primaryColor,
        }),
        { ...values, primaryColor: null }
      );
    }

    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate(values),
      values
    );
    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate({
        ...values,
        primaryColor: "  #1A2B3C  ",
      }),
      { ...values, primaryColor: "#1a2b3c" }
    );
  });

  it("reports invalid color values in Russian in the form and API", async () => {
    const message = { message: "Введите цвет в формате #RRGGBB" };

    await assert.rejects(
      validateYupSchema(
        { deliveryPrice: 300, primaryColor: "#123" },
        restaurantSettingsFormValidationSchema
      ),
      message
    );
    await assert.rejects(
      updateRestaurantSettingsRequestSchema.validate({
        deliveryPrice: 30_000,
        primaryColor: {},
      }),
      message
    );
  });
});
