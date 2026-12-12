import type { PaginatedResponse, SearchPaginationQuery } from "./pagination";

export const PRODUCT_NAME_MAX_LENGTH = 160;
export const PRODUCT_DESCRIPTION_MAX_LENGTH = 5_000;
export const PRODUCT_BASE_COMPOSITION_MAX_LENGTH = 2_000;
export const PRODUCT_LIST_DEFAULT_LIMIT = 20;
export const PRODUCT_LIST_MAX_LIMIT = 100;
export const PRODUCT_SORT_ORDER_MAX = 2_147_483_647;
export const PRODUCT_VARIANT_NAME_MAX_LENGTH = 80;
export const PRODUCT_VARIANT_WEIGHT_MAX_LENGTH = 80;
export const PRODUCT_VARIANT_PRICE_MAX = 2_147_483_647;
export const PRODUCT_VARIANTS_MAX_COUNT = 50;
export const PRODUCT_INGREDIENTS_MAX_COUNT = 50;
export const PRODUCT_ADDONS_MAX_COUNT = 50;
export const PRODUCT_DISCOUNT_PERCENT_MAX = 100;
export const PRODUCT_BADGES = ["BEST_PRICE", "NEW"] as const;
export type ProductBadge = (typeof PRODUCT_BADGES)[number];
export const PRODUCT_BADGE_LABELS = {
  BEST_PRICE: "Суперцена",
  NEW: "Новинка",
} as const satisfies Record<ProductBadge, string>;
export const PRODUCT_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type ProductDto = {
  id: string;
  restaurantId: string;
  categoryId: string;
  category: {
    id: string;
    name: string;
    isPublished: boolean;
  };
  name: string;
  description: string | null;
  baseComposition: string | null;
  imageUrl: string | null;
  imageRevision: number;
  badge: ProductBadge | null;
  discountPercent: number | null;
  sortOrder: number;
  isAvailable: boolean;
  variants: ProductVariantDto[];
  removableIngredients: ProductRemovableIngredientDto[];
  addons: ProductAddonDto[];
  createdAt: string;
  updatedAt: string;
};

export type ProductRemovableIngredientDto = {
  id: string;
  ingredientId: string;
  ingredient: { id: string; name: string };
};

export type ProductAddonDto = {
  id: string;
  addonId: string;
  addon: {
    id: string;
    name: string;
    price: number;
    isAvailable: boolean;
  };
};

export type ProductVariantDto = {
  id: string;
  name: string | null;
  price: number;
  weight: string | null;
  isAvailable: boolean;
  sortOrder: number;
};

export type ProductVariantRequest = {
  id?: string;
  name?: string | null;
  price: number;
  weight?: string | null;
  isAvailable?: boolean;
};

export type ProductPathParams = {
  productId: string;
};

export type ProductListQuery = SearchPaginationQuery & {
  categoryId?: string;
  groupByCategory?: boolean;
  isAvailable?: boolean;
};

export type ProductPageNeighbors = {
  beforeProductId: string | null;
  afterProductId: string | null;
};

export type ProductListItemDto = Pick<
  ProductDto,
  | "id"
  | "categoryId"
  | "category"
  | "name"
  | "baseComposition"
  | "imageUrl"
  | "isAvailable"
  | "updatedAt"
> & { variants: Pick<ProductVariantDto, "isAvailable">[] };
export type ProductAvailabilityDto = Pick<
  ProductDto,
  "id" | "isAvailable" | "updatedAt"
>;
export type ProductImageDto = Pick<
  ProductDto,
  "id" | "imageUrl" | "imageRevision" | "updatedAt"
>;
export type ProductListResponse = PaginatedResponse<ProductListItemDto> & {
  pageNeighbors?: ProductPageNeighbors;
};

export const PRODUCT_MOVE_DIRECTIONS = ["up", "down"] as const;
export type ProductMoveRequest = {
  direction: (typeof PRODUCT_MOVE_DIRECTIONS)[number];
  neighborId: string;
};

export type MoveProductApiRequest = ProductPathParams & {
  categoryId: string;
  data: ProductMoveRequest;
};

export type CreateProductRequest = {
  categoryId: string;
  name: string;
  description?: string | null;
  baseComposition?: string | null;
  badge?: ProductBadge | null;
  discountPercent?: number | null;
  sortOrder?: number;
  isAvailable?: boolean;
  variants: ProductVariantRequest[];
  removableIngredientIds?: string[];
  addonIds?: string[];
};

export type UpdateProductRequest = Partial<CreateProductRequest>;

export type UpdateProductApiRequest = ProductPathParams & {
  data: UpdateProductRequest;
};

export type UpdateProductAvailabilityRequest = {
  isAvailable: boolean;
};

export type UpdateProductAvailabilityApiRequest = ProductPathParams & {
  data: UpdateProductAvailabilityRequest;
};
