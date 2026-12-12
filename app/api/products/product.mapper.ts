import type {
  ProductDto,
  ProductListItemDto,
  ProductAvailabilityDto,
  ProductImageDto,
} from "@/api-contracts";
import type {
  ProductWithCategory,
  ProductImage,
  ProductListItem,
  ProductAvailability,
} from "@/app/api/products/types";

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
  imageRevision: product.imageRevision,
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

export const toProductAvailabilityDto = ({
  id,
  isAvailable,
  updatedAt,
}: ProductAvailability): ProductAvailabilityDto => ({
  id,
  isAvailable,
  updatedAt: updatedAt.toISOString(),
});
export const toProductListItemDto = (
  product: ProductListItem
): ProductListItemDto => ({
  ...toProductAvailabilityDto(product),
  categoryId: product.categoryId,
  category: product.category,
  name: product.name,
  baseComposition: product.baseComposition,
  imageUrl: product.imageUrl,
  variants: product.variants.map(({ isAvailable }) => ({ isAvailable })),
});
export const toProductImageDto = ({
  id,
  imageUrl,
  imageRevision,
  updatedAt,
}: ProductImage): ProductImageDto => ({
  id,
  imageUrl,
  imageRevision,
  updatedAt: updatedAt.toISOString(),
});
