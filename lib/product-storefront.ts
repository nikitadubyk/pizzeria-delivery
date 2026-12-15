import type {
  ProductListItemDto,
  ProductVariantDto,
} from "@/api-contracts/products";

export function formatVariantLabel(
  variant: Pick<ProductVariantDto, "name" | "weight">
): string {
  return [variant.name, variant.weight].filter(Boolean).join(" · ");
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
