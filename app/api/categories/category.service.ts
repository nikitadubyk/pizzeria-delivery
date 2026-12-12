import {
  requireRecord,
  withRepositoryErrors,
} from "@/app/api/common/repository-errors";
import type {
  CategoryOptionDto,
  CreateCategoryRequest,
  ResolvedSearchPaginationQuery,
  UpdateCategoryRequest,
} from "@/api-contracts";
import type { Category } from "@/app/generated/prisma/client";
import type {
  CategoryPage,
  CategoryRepository,
} from "@/app/api/categories/types";
import { categoryRepository } from "./category.repository";
export type { CategoryRepository } from "@/app/api/categories/types";

export class CategoryService {
  constructor(private readonly repository: CategoryRepository) {}

  getPage(
    restaurantId: string,
    pagination: ResolvedSearchPaginationQuery
  ): Promise<CategoryPage> {
    return this.repository.findPage(restaurantId, pagination);
  }

  getOptions(restaurantId: string): Promise<CategoryOptionDto[]> {
    return this.repository.findOptions(restaurantId);
  }

  async getById(restaurantId: string, categoryId: string): Promise<Category> {
    return requireRecord(
      "category",
      await this.repository.findById(restaurantId, categoryId)
    );
  }

  async create(
    restaurantId: string,
    input: CreateCategoryRequest
  ): Promise<Category> {
    return withRepositoryErrors("category", () =>
      this.repository.create(restaurantId, input)
    );
  }

  async update(
    restaurantId: string,
    categoryId: string,
    input: UpdateCategoryRequest
  ): Promise<Category> {
    return withRepositoryErrors("category", () =>
      this.repository.update(restaurantId, categoryId, input)
    );
  }

  async updateVisibility(
    restaurantId: string,
    categoryId: string,
    isPublished: boolean
  ): Promise<Category> {
    return withRepositoryErrors("category", () =>
      this.repository.updateVisibility(restaurantId, categoryId, isPublished)
    );
  }

  async delete(restaurantId: string, categoryId: string): Promise<Category> {
    return withRepositoryErrors("category", () =>
      this.repository.delete(restaurantId, categoryId)
    );
  }
}

export const categoryService = new CategoryService(categoryRepository);
