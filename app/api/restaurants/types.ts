import type { SuperAdminDb } from "@/lib/prisma";
import type { Page } from "@/app/api/common/list-query";
import type {
  CreateRestaurantRequest,
  ResolvedSearchPaginationQuery,
  UpdateRestaurantRequest,
} from "@/api-contracts";
import type { Prisma } from "@/app/generated/prisma/client";
import type { restaurantSelect } from "./restaurant.projection";

export type Restaurant = Prisma.RestaurantGetPayload<{
  select: typeof restaurantSelect;
}>;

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
