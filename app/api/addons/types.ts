import type { Page } from "@/app/api/common/list-query";
import type {
  AddonOptionDto,
  CreateAddonRequest,
  ResolvedSearchPaginationQuery,
  UpdateAddonRequest,
} from "@/api-contracts";
import type { Addon } from "@/app/generated/prisma/client";
import type { ImageRepository } from "@/lib/images/types";

export type AddonPage = Page<Addon>;

export interface AddonRepository extends ImageRepository<Addon> {
  findPage(
    restaurantId: string,
    query: ResolvedSearchPaginationQuery
  ): Promise<AddonPage>;
  findOptions(restaurantId: string): Promise<AddonOptionDto[]>;
  findById(restaurantId: string, addonId: string): Promise<Addon | null>;
  create(restaurantId: string, data: CreateAddonRequest): Promise<Addon>;
  update(
    restaurantId: string,
    addonId: string,
    data: UpdateAddonRequest
  ): Promise<Addon>;
  updateAvailability(
    restaurantId: string,
    addonId: string,
    isAvailable: boolean
  ): Promise<Addon>;
  delete(restaurantId: string, addonId: string): Promise<Addon>;
}
