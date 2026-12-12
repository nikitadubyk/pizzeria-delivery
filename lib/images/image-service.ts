import {
  requireRecord,
  notFoundError,
  withRepositoryErrors,
} from "@/app/api/common/repository-errors";
import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import type {
  ImageKeys,
  ImageRecord,
  ImageRepository,
  ManagedImageStorage,
  StoredImage,
} from "./types";
import { withRetry } from "@/lib/retry";

export function imageKeys(record: ImageKeys): string[] {
  return record.imageKey
    ? [...record.retiredImageKeys, record.imageKey]
    : record.retiredImageKeys;
}

export async function deleteImages(
  storage: Pick<ManagedImageStorage, "deleteMany">,
  keys: string[]
): Promise<void> {
  if (!keys.length) return;
  try {
    await withRetry(() => storage.deleteMany(keys), {
      maxAttempts: 2,
      shouldRetry: () => true,
    });
  } catch (error) {
    console.error("Не удалось удалить изображения", keys, error);
  }
}

export class CatalogImageService<T extends ImageRecord> {
  constructor(
    private readonly resource: "addon" | "product",
    private readonly repository: ImageRepository<T>,
    private readonly findImage: (
      restaurantId: string,
      id: string
    ) => Promise<T | null>,
    private readonly imageStorage: ManagedImageStorage
  ) {}
  private conflict(): ApiError {
    const name = this.resource === "addon" ? "добавки" : "продукта";
    return new ApiError(
      `Изображение ${name} уже изменилось. Откройте форму заново.`,
      HttpStatus.CONFLICT
    );
  }
  async deleteFiles(record: ImageKeys): Promise<void> {
    await deleteImages(this.imageStorage, imageKeys(record));
  }
  async reserveImageUpload(restaurantId: string, id: string): Promise<number> {
    return withRepositoryErrors(this.resource, () =>
      this.repository.reserveImageUpload(restaurantId, id)
    );
  }

  async attachUploadedImage(
    restaurantId: string,
    id: string,
    revision: number,
    image: StoredImage
  ): Promise<T> {
    const current = await this.findImage(restaurantId, id);
    if (current?.imageKey === image.key) {
      await this.cleanRetiredImages(current);
      return current;
    }
    if (!current || current.imageRevision !== revision) {
      return this.discardUpload(current, image.key);
    }

    let saved: T | null;
    try {
      saved = await this.repository.updateImage(
        restaurantId,
        id,
        revision,
        image,
        current.imageKey
      );
    } catch (error) {
      // The write may have committed even if the repository did not return a result.
      const latest = await this.findImage(restaurantId, id).catch(
        () => undefined
      );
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
      const latest = await this.findImage(restaurantId, id);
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
    id: string,
    imageRevision: number
  ): Promise<T> {
    const current = requireRecord(
      this.resource,
      await this.findImage(restaurantId, id)
    );
    const saved =
      current.imageRevision === imageRevision
        ? await this.repository.updateImage(
            restaurantId,
            id,
            imageRevision,
            null,
            current.imageKey
          )
        : null;
    if (!saved) {
      throw this.conflict();
    }

    await this.cleanRetiredImages(saved);
    return saved;
  }

  private async discardUpload(
    current: T | null,
    fileKey: string
  ): Promise<never> {
    await this.deleteImage(fileKey);
    if (!current) {
      throw notFoundError(this.resource);
    }
    throw this.conflict();
  }

  private async cleanRetiredImages(record: T): Promise<void> {
    if (record.retiredImageKeys.length === 0) return;
    try {
      await this.imageStorage.deleteMany(record.retiredImageKeys);
      await this.repository.clearRetiredImages(
        record.restaurantId,
        record.id,
        record.retiredImageKeys
      );
    } catch (error) {
      console.error("Не удалось очистить предыдущие изображения", error);
    }
  }

  private async deleteImage(key: string | null): Promise<void> {
    if (!key) return;
    try {
      await this.imageStorage.delete(key);
    } catch (error) {
      console.error("Не удалось удалить файл изображения", error);
    }
  }
}
