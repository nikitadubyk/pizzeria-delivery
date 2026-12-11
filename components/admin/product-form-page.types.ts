import type { ProductBadge } from "@/api-contracts/products";

export type ProductVariantFormValues = {
  id?: string;
  name: string;
  price: number | string;
  weight: string;
  isAvailable: boolean;
};

export type ProductFormValues = {
  badge: ProductBadge | null;
  discountPercent: string;
  categoryId: string;
  name: string;
  description: string;
  baseComposition: string;
  addonIds: string[];
  sortOrder: number;
  isAvailable: boolean;
  image: File | null;
  removeImage: boolean;
  variants: ProductVariantFormValues[];
};

export type ProductFormPageProps = {
  productId?: string;
};
