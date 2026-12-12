import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  prepareNewVariants,
  prepareVariantUpdates,
  variantChanges,
} from "./product-variant";

describe("Product variants", () => {
  it("prepares simple and named variants in display order", () => {
    assert.deepEqual(
      prepareNewVariants([
        { price: 15_000 },
        {
          name: "Большой",
          price: 25_000,
          weight: "400 мл",
          isAvailable: false,
        },
      ]),
      [
        {
          name: null,
          price: 15_000,
          weight: null,
          isAvailable: true,
          sortOrder: 0,
        },
        {
          name: "Большой",
          price: 25_000,
          weight: "400 мл",
          isAvailable: false,
          sortOrder: 1,
        },
      ]
    );
  });

  it("keeps existing ids while preparing a replacement", () => {
    assert.equal(
      prepareVariantUpdates([
        { id: "variant-id", name: "30 см", price: 57_900 },
      ])[0].id,
      "variant-id"
    );
  });

  it("uses the checked restaurant relation when adding to an existing product", () => {
    const [variant] = variantChanges("restaurant-id", [
      {
        name: "44 см",
        price: 79_900,
        weight: "900 г",
        isAvailable: true,
        sortOrder: 1,
      },
    ]).create;

    assert.deepEqual(variant.restaurant, {
      connect: { id: "restaurant-id" },
    });
    assert.equal("restaurantId" in variant, false);
  });

  it("lets the parent relation scope variants created with a new product", () => {
    const [variant] = prepareNewVariants([
      {
        price: 57_900,
        id: "ignored",
      },
    ]);
    assert.equal("id" in variant, false);

    assert.equal("restaurantId" in variant, false);
    assert.equal("restaurant" in variant, false);
  });
});
