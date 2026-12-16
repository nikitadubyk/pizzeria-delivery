import assert from "node:assert/strict";
import { it } from "node:test";

import type { ProductDto, ProductVariantDto } from "@/api-contracts/products";

import { formatKopecks } from "./money";
import { formatStorefrontPrice } from "./price";
import {
  formatVariantLabel,
  getProductStorefrontBlocker,
} from "./product-storefront";

it("separates variant details only when both are present", () => {
  const name = "25 см";
  const weight = "410 г";
  assert.equal(formatVariantLabel({ name, weight }), "25 см · 410 г");
  assert.equal(formatVariantLabel({ name, weight: null }), name);
  assert.equal(formatVariantLabel({ name: null, weight }), weight);
  assert.equal(formatVariantLabel({ name: null, weight: null }), "");
});

it("shows the price prefix only for prices that vary after rounding", () => {
  const price = formatStorefrontPrice(10001, 50, 10002);
  assert.equal(price.price, formatKopecks(5001));
  assert.equal(price.originalPrice, `от ${formatKopecks(10001)}`);
  assert.equal(
    formatStorefrontPrice(100, 0, 200).price,
    `от ${formatKopecks(100)}`
  );
});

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
