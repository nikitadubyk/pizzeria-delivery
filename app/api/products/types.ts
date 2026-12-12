import type { Page } from "@/app/api/common/list-query";
import type {
  CreateProductRequest,
  ProductListQuery,
  ProductMoveRequest,
  ProductPageNeighbors,
  ProductVariantRequest,
  ResolvedSearchPaginationQuery,
  UpdateProductRequest,
} from "@/api-contracts";
import type { Prisma } from "@/app/generated/prisma/client";
import type { ImageRepository, ImageKeys } from "@/lib/images/types";
import type {
  productAvailabilitySelect,
  productImageSelect,
  productListSelect,
  productDetailsSelect,
} from "./product.projection";

export type ProductWithCategory = Prisma.ProductGetPayload<{
  select: typeof productDetailsSelect;
}>;

export type ProductImage = Prisma.ProductGetPayload<{
  select: typeof productImageSelect;
}>;
export type ProductAvailability = Prisma.ProductGetPayload<{
  select: typeof productAvailabilitySelect;
}>;
export type ProductListItem = Prisma.ProductGetPayload<{
  select: typeof productListSelect;
}>;
export type ProductPage = Page<ProductListItem> & {
  pageNeighbors?: ProductPageNeighbors;
};

export type ProductRemovableIngredientWrite = {
  ingredientId: string;
};

export type ProductAddonWrite = { addonId: string };

export type ProductData = Omit<
  CreateProductRequest,
  "variants" | "removableIngredientIds" | "addonIds"
>;
export type ProductVariantWrite = Omit<ProductVariantRequest, "id"> & {
  id?: string;
  sortOrder: number;
};

export type ResolvedProductListQuery = ResolvedSearchPaginationQuery &
  Pick<ProductListQuery, "categoryId" | "groupByCategory" | "isAvailable">;

export interface ProductRepository extends ImageRepository<ProductImage> {
  findPage(
    restaurantId: string,
    query: ResolvedProductListQuery
  ): Promise<ProductPage>;
  findImage(
    restaurantId: string,
    productId: string
  ): Promise<ProductImage | null>;
  findById(
    restaurantId: string,
    productId: string
  ): Promise<ProductWithCategory | null>;
  categoryExists(restaurantId: string, categoryId: string): Promise<boolean>;
  ingredientsCount(
    restaurantId: string,
    ingredientIds: readonly string[]
  ): Promise<number>;
  addonsCount(
    restaurantId: string,
    addonIds: readonly string[]
  ): Promise<number>;
  create(
    restaurantId: string,
    data: ProductData,
    variants: readonly ProductVariantWrite[],
    removableIngredients: readonly ProductRemovableIngredientWrite[],
    addons: readonly ProductAddonWrite[]
  ): Promise<ProductWithCategory>;
  update(
    restaurantId: string,
    productId: string,
    data: Omit<
      UpdateProductRequest,
      "variants" | "removableIngredientIds" | "addonIds"
    >,
    variants?: readonly ProductVariantWrite[],
    removableIngredients?: readonly ProductRemovableIngredientWrite[],
    addons?: readonly ProductAddonWrite[]
  ): Promise<ProductWithCategory>;
  updateAvailability(
    restaurantId: string,
    productId: string,
    isAvailable: boolean
  ): Promise<ProductAvailability>;
  move(
    restaurantId: string,
    productId: string,
    input: ProductMoveRequest
  ): Promise<void>;
  delete(
    restaurantId: string,
    productId: string
  ): Promise<ProductWithCategory & ImageKeys>;
}
