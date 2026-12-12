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
import type { productInclude } from "./product.projection";

export type ProductWithCategory = Prisma.ProductGetPayload<{
  include: typeof productInclude;
}>;

export type ProductPage = {
  items: ProductWithCategory[];
  total: number;
  pageNeighbors?: ProductPageNeighbors;
};

export type ProductUpdateData = UpdateProductRequest & {
  imageUrl?: string | null;
  imageKey?: string | null;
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

export interface ProductRepository {
  findPage(
    restaurantId: string,
    query: ResolvedProductListQuery
  ): Promise<ProductPage>;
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
      ProductUpdateData,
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
  ): Promise<ProductWithCategory>;
  move(
    restaurantId: string,
    productId: string,
    input: ProductMoveRequest
  ): Promise<void>;
  delete(restaurantId: string, productId: string): Promise<ProductWithCategory>;
}

export type StoredProductImage = {
  key: string;
  url: string;
};

export interface ProductImageStorage {
  delete(key: string): Promise<void>;
  deleteMany(keys: readonly string[]): Promise<void>;
}
