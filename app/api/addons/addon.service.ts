import type {
  AddonOptionDto,
  CreateAddonRequest,
  ResolvedSearchPaginationQuery,
  UpdateAddonRequest,
} from "@/api-contracts";
import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import { getOffsetPagination } from "@/app/api/common/list-query";
import { Prisma, type Addon } from "@/app/generated/prisma/client";
import { catalogImageStorage } from "@/lib/images/image-storage";
import type { ManagedImageStorage, StoredImage } from "@/lib/images/types";
import { getRestaurantDb } from "@/lib/prisma";
import type { AddonPage, AddonRepository } from "./types";

export class AddonServiceError extends ApiError {
  constructor(message: string, status: HttpStatus) {
    super(message, status);
    this.name = "AddonServiceError";
  }
}

function mapRepositoryError(error: unknown): never {
  if (error instanceof AddonServiceError) throw error;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") {
      throw new AddonServiceError("Добавка не найдена", HttpStatus.NOT_FOUND);
    }
    if (error.code === "P2003") {
      throw new AddonServiceError(
        "Добавка используется и не может быть удалена",
        HttpStatus.CONFLICT
      );
    }
  }
  throw error;
}

export class AddonService {
  constructor(
    private readonly repository: AddonRepository,
    private readonly imageStorage: ManagedImageStorage = catalogImageStorage
  ) {}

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
    const addon = await this.repository.findById(restaurantId, addonId);
    if (!addon)
      throw new AddonServiceError("Добавка не найдена", HttpStatus.NOT_FOUND);
    return addon;
  }

  async create(restaurantId: string, data: CreateAddonRequest): Promise<Addon> {
    try {
      return await this.repository.create(restaurantId, data);
    } catch (error) {
      return mapRepositoryError(error);
    }
  }

  async update(
    restaurantId: string,
    addonId: string,
    data: UpdateAddonRequest
  ): Promise<Addon> {
    try {
      return await this.repository.update(restaurantId, addonId, data);
    } catch (error) {
      return mapRepositoryError(error);
    }
  }

  async updateAvailability(
    restaurantId: string,
    addonId: string,
    isAvailable: boolean
  ): Promise<Addon> {
    try {
      return await this.repository.updateAvailability(
        restaurantId,
        addonId,
        isAvailable
      );
    } catch (error) {
      return mapRepositoryError(error);
    }
  }

  async reserveImageUpload(
    restaurantId: string,
    addonId: string
  ): Promise<number> {
    try {
      return await this.repository.reserveImageUpload(restaurantId, addonId);
    } catch (error) {
      return mapRepositoryError(error);
    }
  }

  async attachUploadedImage(
    restaurantId: string,
    addonId: string,
    revision: number,
    image: StoredImage
  ): Promise<Addon> {
    const current = await this.repository.findById(restaurantId, addonId);
    if (current?.imageKey === image.key) {
      await this.cleanRetiredImages(current);
      return current;
    }
    if (!current || current.imageRevision !== revision) {
      return this.discardUpload(current, image.key);
    }

    let saved: Addon | null;
    try {
      saved = await this.repository.updateImage(
        restaurantId,
        addonId,
        revision,
        image,
        current.imageKey
      );
    } catch (error) {
      // The write may have committed even if the repository did not return a result.
      const latest = await this.repository
        .findById(restaurantId, addonId)
        .catch(() => undefined);
      if (latest?.imageKey === image.key) {
        await this.cleanRetiredImages(latest);
        return latest;
      }
      if (latest === null || (latest && latest.imageRevision !== revision)) {
        await this.deleteImage(image.key);
      }
      throw error;
    }

    if (!saved) {
      const latest = await this.repository.findById(restaurantId, addonId);
      if (latest?.imageKey === image.key) {
        await this.cleanRetiredImages(latest);
        return latest;
      }
      return this.discardUpload(latest, image.key);
    }

    await this.cleanRetiredImages(saved);
    return saved;
  }

  async removeImage(
    restaurantId: string,
    addonId: string,
    imageRevision: number
  ): Promise<Addon> {
    const current = await this.getById(restaurantId, addonId);
    const saved =
      current.imageRevision === imageRevision
        ? await this.repository.updateImage(
            restaurantId,
            addonId,
            imageRevision,
            null,
            current.imageKey
          )
        : null;
    if (!saved) {
      throw new AddonServiceError(
        "Изображение добавки уже изменилось. Откройте форму заново.",
        HttpStatus.CONFLICT
      );
    }

    await this.cleanRetiredImages(saved);
    return saved;
  }

  private async discardUpload(
    current: Addon | null,
    fileKey: string
  ): Promise<never> {
    await this.deleteImage(fileKey);
    if (!current) {
      throw new AddonServiceError("Добавка не найдена", HttpStatus.NOT_FOUND);
    }
    throw new AddonServiceError(
      "Изображение добавки уже изменилось. Загрузите файл ещё раз.",
      HttpStatus.CONFLICT
    );
  }

  async delete(restaurantId: string, addonId: string): Promise<Addon> {
    try {
      const addon = await this.repository.delete(restaurantId, addonId);
      const keys = addon.imageKey
        ? [...addon.retiredImageKeys, addon.imageKey]
        : addon.retiredImageKeys;
      try {
        if (keys.length) await this.imageStorage.deleteMany(keys);
      } catch (error) {
        console.error(
          "Не удалось удалить изображения удалённой добавки",
          keys,
          error
        );
      }
      return addon;
    } catch (error) {
      return mapRepositoryError(error);
    }
  }

  private async cleanRetiredImages(addon: Addon): Promise<void> {
    if (addon.retiredImageKeys.length === 0) return;
    try {
      await this.imageStorage.deleteMany(addon.retiredImageKeys);
      await this.repository.clearRetiredImages(
        addon.restaurantId,
        addon.id,
        addon.retiredImageKeys
      );
    } catch (error) {
      console.error(
        "Не удалось очистить предыдущие изображения добавки",
        error
      );
    }
  }

  private async deleteImage(key: string | null): Promise<void> {
    if (!key) return;
    try {
      await this.imageStorage.delete(key);
    } catch (error) {
      console.error("Не удалось удалить файл изображения добавки", error);
    }
  }
}

const addonRepository: AddonRepository = {
  findPage: async (restaurantId, { page, limit, search }) => {
    const db = getRestaurantDb(restaurantId);
    const where = search
      ? { name: { contains: search, mode: "insensitive" as const } }
      : {};
    const [items, total] = await db.$transaction([
      db.addon.findMany({
        where,
        orderBy: [{ name: "asc" }, { id: "asc" }],
        ...getOffsetPagination({ page, limit }),
      }),
      db.addon.count({ where }),
    ]);
    return { items, total };
  },
  findOptions: (restaurantId) =>
    getRestaurantDb(restaurantId).addon.findMany({
      select: { id: true, name: true, price: true, isAvailable: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    }),
  findById: (restaurantId, addonId) =>
    getRestaurantDb(restaurantId).addon.findUnique({ where: { id: addonId } }),
  create: (restaurantId, data) =>
    getRestaurantDb(restaurantId).addon.create({
      data: { ...data, restaurantId },
    }),
  update: (restaurantId, addonId, data) =>
    getRestaurantDb(restaurantId).addon.update({
      where: { id: addonId },
      data,
    }),
  reserveImageUpload: async (restaurantId, addonId) => {
    const addon = await getRestaurantDb(restaurantId).addon.update({
      where: { id: addonId },
      data: { imageRevision: { increment: 1 } },
      select: { imageRevision: true },
    });
    return addon.imageRevision;
  },
  updateImage: async (
    restaurantId,
    addonId,
    expectedRevision,
    image,
    previousKey
  ) => {
    const [addon] = await getRestaurantDb(
      restaurantId
    ).addon.updateManyAndReturn({
      where: { id: addonId, imageRevision: expectedRevision },
      data: {
        imageKey: image?.key ?? null,
        imageUrl: image?.url ?? null,
        imageRevision: { increment: 1 },
        ...(previousKey && { retiredImageKeys: { push: previousKey } }),
      },
    });
    return addon ?? null;
  },
  clearRetiredImages: async (restaurantId, addonId, deletedKeys) => {
    await getRestaurantDb(restaurantId).addon.updateMany({
      where: { id: addonId, retiredImageKeys: { equals: deletedKeys } },
      data: { retiredImageKeys: { set: [] } },
    });
  },
  updateAvailability: (restaurantId, addonId, isAvailable) =>
    getRestaurantDb(restaurantId).addon.update({
      where: { id: addonId },
      data: { isAvailable },
    }),
  delete: (restaurantId, addonId) =>
    getRestaurantDb(restaurantId).addon.delete({ where: { id: addonId } }),
};

export const addonService = new AddonService(addonRepository);
