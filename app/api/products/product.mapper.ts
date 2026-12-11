import type { ProductDto } from "@/api-contracts";
import type { ProductWithCategory } from "@/app/api/products/types";

import { toProductVariantDto } from "./product-variant.mapper";

export const toProductDto = (product: ProductWithCategory): ProductDto => ({
  id: product.id,
  restaurantId: product.restaurantId,
  categoryId: product.categoryId,
  category: product.category,
  name: product.name,
  description: product.description,
  baseComposition: product.baseComposition,
  imageUrl: product.imageUrl,
  badge: product.badge,
  discountPercent: product.discountPercent,
  sortOrder: product.sortOrder,
  isAvailable: product.isAvailable,
  variants: product.variants.map(toProductVariantDto),
  removableIngredients: product.removableIngredients.map(
    ({ id, ingredientId, ingredient }) => ({
      id,
      ingredientId,
      ingredient,
    })
  ),
  addons: product.addons.map(({ id, addonId, addon }) => ({
    id,
    addonId,
    addon,
  })),
  createdAt: product.createdAt.toISOString(),
  updatedAt: product.updatedAt.toISOString(),
});
