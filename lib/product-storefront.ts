import type {
  ProductListItemDto,
  ProductVariantDto,
} from "@/api-contracts/products";
import { joinStrings } from "./join-strings";

export function formatVariantLabel(
  variant: Pick<ProductVariantDto, "name" | "weight">
): string {
  return joinStrings([variant.name, variant.weight], " · ");
}

export function getProductStorefrontBlocker(
  product: Pick<ProductListItemDto, "category" | "variants">
): string | null {
  if (!product.category.isPublished) return "Категория скрыта";
  if (product.variants.length === 0) return "Нет вариантов с ценой";
  if (!product.variants.some((variant) => variant.isAvailable)) {
    return "Нет доступных вариантов";
  }

  return null;
}
