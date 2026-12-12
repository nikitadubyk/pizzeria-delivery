import type { ProductVariantDto } from "@/api-contracts";

export const toProductVariantDto = (
  variant: ProductVariantDto
): ProductVariantDto => ({
  id: variant.id,
  name: variant.name,
  price: variant.price,
  weight: variant.weight,
  isAvailable: variant.isAvailable,
  sortOrder: variant.sortOrder,
});
