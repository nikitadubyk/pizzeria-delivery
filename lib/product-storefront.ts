import type { ProductListItemDto } from "@/api-contracts/products";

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
