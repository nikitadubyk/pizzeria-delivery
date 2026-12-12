import type { SuperAdminDb } from "@/lib/prisma";
import {
  requireRecord,
  withRepositoryErrors,
} from "@/app/api/common/repository-errors";
import type {
  CreateRestaurantRequest,
  ResolvedSearchPaginationQuery,
  UpdateRestaurantRequest,
} from "@/api-contracts";
import type { Restaurant } from "@/app/generated/prisma/client";
import type {
  RestaurantPage,
  RestaurantRepository,
} from "@/app/api/restaurants/types";
import { catalogImageStorage } from "@/lib/images/image-storage";
import type { ManagedImageStorage } from "@/lib/images/types";
import { deleteImages } from "@/lib/images/image-service";
import { restaurantRepository } from "./restaurant.repository";
export type { RestaurantRepository } from "@/app/api/restaurants/types";

export class RestaurantService {
  constructor(
    private readonly repository: RestaurantRepository,
    private readonly imageStorage: Pick<
      ManagedImageStorage,
      "deleteMany"
    > = catalogImageStorage
  ) {}

  getPage(
    db: SuperAdminDb,
    pagination: ResolvedSearchPaginationQuery
  ): Promise<RestaurantPage> {
    return this.repository.findPage(db, pagination);
  }

  async getById(db: SuperAdminDb, restaurantId: string): Promise<Restaurant> {
    return requireRecord(
      "restaurant",
      await this.repository.findById(db, restaurantId)
    );
  }

  async create(
    db: SuperAdminDb,
    input: CreateRestaurantRequest
  ): Promise<Restaurant> {
    return withRepositoryErrors("restaurant", () =>
      this.repository.create(db, input)
    );
  }

  async update(
    db: SuperAdminDb,
    restaurantId: string,
    input: UpdateRestaurantRequest
  ): Promise<Restaurant> {
    return withRepositoryErrors("restaurant", () =>
      this.repository.update(db, restaurantId, input)
    );
  }

  async delete(db: SuperAdminDb, restaurantId: string): Promise<Restaurant> {
    return withRepositoryErrors("restaurant", async () => {
      const { restaurant, imageKeys } = await this.repository.delete(
        db,
        restaurantId
      );
      await deleteImages(this.imageStorage, imageKeys);
      return restaurant;
    });
  }
}

export const restaurantService = new RestaurantService(restaurantRepository);
