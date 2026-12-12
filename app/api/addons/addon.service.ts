import {
  requireRecord,
  withRepositoryErrors,
} from "@/app/api/common/repository-errors";
import type {
  AddonOptionDto,
  CreateAddonRequest,
  ResolvedSearchPaginationQuery,
  UpdateAddonRequest,
} from "@/api-contracts";
import { CatalogImageService } from "@/lib/images/image-service";
import type { Addon } from "@/app/generated/prisma/client";
import { catalogImageStorage } from "@/lib/images/image-storage";
import type { ManagedImageStorage } from "@/lib/images/types";
import type { AddonPage, AddonRepository } from "./types";
import { addonRepository } from "./addon.repository";
export class AddonService {
  constructor(
    private readonly repository: AddonRepository,
    imageStorage: ManagedImageStorage = catalogImageStorage
  ) {
    this.images = new CatalogImageService(
      "addon",
      repository,
      (restaurantId, id) => repository.findById(restaurantId, id),
      imageStorage
    );
  }
  readonly images: CatalogImageService<Addon>;

  getPage(
    restaurantId: string,
    query: ResolvedSearchPaginationQuery
  ): Promise<AddonPage> {
    return this.repository.findPage(restaurantId, query);
  }

  getOptions(restaurantId: string): Promise<AddonOptionDto[]> {
    return this.repository.findOptions(restaurantId);
  }

  async getById(restaurantId: string, addonId: string): Promise<Addon> {
    return requireRecord(
      "addon",
      await this.repository.findById(restaurantId, addonId)
    );
  }

  async create(restaurantId: string, data: CreateAddonRequest): Promise<Addon> {
    return withRepositoryErrors("addon", () =>
      this.repository.create(restaurantId, data)
    );
  }

  async update(
    restaurantId: string,
    addonId: string,
    data: UpdateAddonRequest
  ): Promise<Addon> {
    return withRepositoryErrors("addon", () =>
      this.repository.update(restaurantId, addonId, data)
    );
  }

  async updateAvailability(
    restaurantId: string,
    addonId: string,
    isAvailable: boolean
  ): Promise<Addon> {
    return withRepositoryErrors("addon", () =>
      this.repository.updateAvailability(restaurantId, addonId, isAvailable)
    );
  }

  async delete(restaurantId: string, addonId: string): Promise<Addon> {
    return withRepositoryErrors("addon", async () => {
      const addon = await this.repository.delete(restaurantId, addonId);
      await this.images.deleteFiles(addon);
      return addon;
    });
  }
}

export const addonService = new AddonService(addonRepository);
