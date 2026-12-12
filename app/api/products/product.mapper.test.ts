import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { toProductDto } from "./product.mapper";
import type { ProductWithCategory } from "./types";

describe("toProductDto", () => {
  it("serializes public product fields without exposing the storage key", () => {
    const product: ProductWithCategory = {
      id: "product-id",
      restaurantId: "restaurant-id",
      categoryId: "category-id",
      name: "Маргарита",
      slug: "margarita",
      description: "Классическая пицца",
      baseComposition: "Тесто, томаты, моцарелла",
      imageUrl: "https://example.com/pizza.webp",
      imageKey: "private-uploadthing-key",
      badge: "NEW",
      discountPercent: 15,
      sortOrder: 10,
      isAvailable: false,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-02T00:00:00.000Z"),
      category: { id: "category-id", name: "Пицца", isPublished: true },
      variants: [
        {
          id: "variant-id",
          restaurantId: "restaurant-id",
          productId: "product-id",
          name: "30 см",
          price: 57_900,
          weight: "520 г",
          isAvailable: true,
          sortOrder: 0,
          createdAt: new Date("2026-01-01T00:00:00.000Z"),
          updatedAt: new Date("2026-01-01T00:00:00.000Z"),
        },
      ],
      removableIngredients: [
        {
          id: "product-ingredient-id",
          restaurantId: "restaurant-id",
          productId: "product-id",
          ingredientId: "ingredient-id",
          createdAt: new Date("2026-01-01T00:00:00.000Z"),
          updatedAt: new Date("2026-01-01T00:00:00.000Z"),
          ingredient: { id: "ingredient-id", name: "Моцарелла" },
        },
      ],
      addons: [
        {
          id: "product-addon-id",
          restaurantId: "restaurant-id",
          productId: "product-id",
          addonId: "addon-id",
          createdAt: new Date("2026-01-01T00:00:00.000Z"),
          updatedAt: new Date("2026-01-01T00:00:00.000Z"),
          addon: {
            id: "addon-id",
            name: "Дополнительный сыр",
            price: 12_000,
            isAvailable: true,
          },
        },
      ],
    };

    assert.deepEqual(toProductDto(product), {
      id: "product-id",
      restaurantId: "restaurant-id",
      categoryId: "category-id",
      category: { id: "category-id", name: "Пицца", isPublished: true },
      name: "Маргарита",
      description: "Классическая пицца",
      baseComposition: "Тесто, томаты, моцарелла",
      imageUrl: "https://example.com/pizza.webp",
      badge: "NEW",
      discountPercent: 15,
      sortOrder: 10,
      isAvailable: false,
      variants: [
        {
          id: "variant-id",
          name: "30 см",
          price: 57_900,
          weight: "520 г",
          isAvailable: true,
          sortOrder: 0,
        },
      ],
      removableIngredients: [
        {
          id: "product-ingredient-id",
          ingredientId: "ingredient-id",
          ingredient: { id: "ingredient-id", name: "Моцарелла" },
        },
      ],
      addons: [
        {
          id: "product-addon-id",
          addonId: "addon-id",
          addon: {
            id: "addon-id",
            name: "Дополнительный сыр",
            price: 12_000,
            isAvailable: true,
          },
        },
      ],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
    });
  });
});
