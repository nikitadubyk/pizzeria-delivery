import type { Page } from "@/app/api/common/list-query";
import type {
  CategoryOptionDto,
  CreateCategoryRequest,
  ResolvedSearchPaginationQuery,
  UpdateCategoryRequest,
} from "@/api-contracts";
import type { Category } from "@/app/generated/prisma/client";

export type CategoryPage = Page<Category>;

export interface CategoryRepository {
  findPage(
    restaurantId: string,
    pagination: ResolvedSearchPaginationQuery
  ): Promise<CategoryPage>;
  findOptions(restaurantId: string): Promise<CategoryOptionDto[]>;
  findById(restaurantId: string, categoryId: string): Promise<Category | null>;
  create(restaurantId: string, data: CreateCategoryRequest): Promise<Category>;
  update(
    restaurantId: string,
    categoryId: string,
    data: UpdateCategoryRequest
  ): Promise<Category>;
  updateVisibility(
    restaurantId: string,
    categoryId: string,
    isPublished: boolean
  ): Promise<Category>;
  delete(restaurantId: string, categoryId: string): Promise<Category>;
}
