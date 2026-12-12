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
  isAvailable: boolean;
  image: File | null;
  removeImageRevision: number | null;
  variants: ProductVariantFormValues[];
};

export type ProductFormPageProps = {
  productId?: string;
};
