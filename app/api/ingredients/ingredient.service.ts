import {
  requireRecord,
  withRepositoryErrors,
} from "@/app/api/common/repository-errors";
import type {
  IngredientOptionDto,
  CreateIngredientRequest,
  ResolvedSearchPaginationQuery,
  UpdateIngredientRequest,
} from "@/api-contracts";
import type { Ingredient } from "@/app/generated/prisma/client";
import type { IngredientPage, IngredientRepository } from "./types";
import { ingredientRepository } from "./ingredient.repository";
export type { IngredientRepository } from "./types";

export class IngredientService {
  constructor(private readonly repository: IngredientRepository) {}

  getPage(
    restaurantId: string,
    query: ResolvedSearchPaginationQuery
  ): Promise<IngredientPage> {
    return this.repository.findPage(restaurantId, query);
  }

  getOptions(restaurantId: string): Promise<IngredientOptionDto[]> {
    return this.repository.findOptions(restaurantId);
  }

  async getById(
    restaurantId: string,
    ingredientId: string
  ): Promise<Ingredient> {
    return requireRecord(
      "ingredient",
      await this.repository.findById(restaurantId, ingredientId)
    );
  }

  async create(
    restaurantId: string,
    input: CreateIngredientRequest
  ): Promise<Ingredient> {
    return withRepositoryErrors("ingredient", () =>
      this.repository.create(restaurantId, input)
    );
  }

  async update(
    restaurantId: string,
    ingredientId: string,
    input: UpdateIngredientRequest
  ): Promise<Ingredient> {
    return withRepositoryErrors("ingredient", () =>
      this.repository.update(restaurantId, ingredientId, input)
    );
  }

  async delete(
    restaurantId: string,
    ingredientId: string
  ): Promise<Ingredient> {
    return withRepositoryErrors("ingredient", () =>
      this.repository.delete(restaurantId, ingredientId)
    );
  }
}

export const ingredientService = new IngredientService(ingredientRepository);
