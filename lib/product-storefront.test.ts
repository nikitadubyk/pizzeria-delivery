import assert from "node:assert/strict";
import { it } from "node:test";

import type { ProductDto, ProductVariantDto } from "@/api-contracts/products";

import { getProductStorefrontBlocker } from "./product-storefront";

it("explains why a product cannot appear on the storefront", () => {
  const product: Pick<ProductDto, "category" | "variants"> = {
    category: { id: "pizza", name: "Пицца", isPublished: true },
    variants: [],
  };
  const variant: ProductVariantDto = {
    id: "small",
    name: "25 см",
    price: 25000,
    weight: null,
    isAvailable: false,
    sortOrder: 0,
  };

  assert.equal(getProductStorefrontBlocker(product), "Нет вариантов с ценой");
  product.variants.push(variant);
  assert.equal(getProductStorefrontBlocker(product), "Нет доступных вариантов");
  variant.isAvailable = true;
  assert.equal(getProductStorefrontBlocker(product), null);
  product.category.isPublished = false;
  assert.equal(getProductStorefrontBlocker(product), "Категория скрыта");
});
