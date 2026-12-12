import type { SuperAdminDb } from "@/lib/prisma";
import type { Page } from "@/app/api/common/list-query";
import type {
  CreateRestaurantRequest,
  ResolvedSearchPaginationQuery,
  UpdateRestaurantRequest,
} from "@/api-contracts";
import type { Restaurant } from "@/app/generated/prisma/client";

export type RestaurantPage = Page<Restaurant>;

export type RestaurantDeletion = {
  restaurant: Restaurant;
  imageKeys: string[];
};

export interface RestaurantRepository {
  findPage(
    db: SuperAdminDb,
    pagination: ResolvedSearchPaginationQuery
  ): Promise<RestaurantPage>;
  findById(db: SuperAdminDb, restaurantId: string): Promise<Restaurant | null>;
  create(db: SuperAdminDb, data: CreateRestaurantRequest): Promise<Restaurant>;
  update(
    db: SuperAdminDb,
    restaurantId: string,
    data: UpdateRestaurantRequest
  ): Promise<Restaurant>;
  delete(db: SuperAdminDb, restaurantId: string): Promise<RestaurantDeletion>;
}
