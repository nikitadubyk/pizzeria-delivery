import type {
  AddonOptionDto,
  CreateAddonRequest,
  ResolvedSearchPaginationQuery,
  UpdateAddonRequest,
} from "@/api-contracts";
import type { Addon } from "@/app/generated/prisma/client";
import type { StoredImage } from "@/lib/images/types";

export type AddonPage = { items: Addon[]; total: number };

export interface AddonRepository {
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
  reserveImageUpload(restaurantId: string, addonId: string): Promise<number>;
  updateImage(
    restaurantId: string,
    addonId: string,
    expectedRevision: number,
    image: StoredImage | null,
    previousKey: string | null
  ): Promise<Addon | null>;
  clearRetiredImages(
    restaurantId: string,
    addonId: string,
    deletedKeys: string[]
  ): Promise<void>;
  updateAvailability(
    restaurantId: string,
    addonId: string,
    isAvailable: boolean
  ): Promise<Addon>;
  delete(restaurantId: string, addonId: string): Promise<Addon>;
}
