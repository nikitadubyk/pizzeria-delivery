import type { ImageRecord, ImageRepository } from "./types";

// Keep the model-specific Prisma delegates typed, share the revision and cleanup conditions.
type ImageOperations<T> = {
  update(
    restaurantId: string,
    args: {
      where: { id: string };
      data: { imageRevision: { increment: number } };
      select: { imageRevision: true };
    }
  ): Promise<{ imageRevision: number }>;
  updateManyAndReturn(
    restaurantId: string,
    args: {
      where: { id: string; imageRevision: number };
      data: {
        imageKey: string | null;
        imageUrl: string | null;
        imageRevision: { increment: number };
        retiredImageKeys?: { push: string };
      };
    }
  ): Promise<T[]>;
  updateMany(
    restaurantId: string,
    args: {
      where: { id: string; retiredImageKeys: { equals: string[] } };
      data: { retiredImageKeys: { set: string[] } };
    }
  ): Promise<unknown>;
};
export function imageWrites<T extends ImageRecord>(
  operations: ImageOperations<T>
): ImageRepository<T> {
  return {
    reserveImageUpload: async (restaurantId, id) => {
      const record = await operations.update(restaurantId, {
        where: { id },
        data: { imageRevision: { increment: 1 } },
        select: { imageRevision: true },
      });
      return record.imageRevision;
    },
    updateImage: async (
      restaurantId,
      id,
      expectedRevision,
      image,
      previousKey
    ) => {
      const [record] = await operations.updateManyAndReturn(restaurantId, {
        where: { id, imageRevision: expectedRevision },
        data: {
          imageKey: image?.key ?? null,
          imageUrl: image?.url ?? null,
          imageRevision: { increment: 1 },
          ...(previousKey && { retiredImageKeys: { push: previousKey } }),
        },
      });
      return record ?? null;
    },
    clearRetiredImages: async (restaurantId, id, deletedKeys) => {
      await operations.updateMany(restaurantId, {
        where: { id, retiredImageKeys: { equals: deletedKeys } },
        data: { retiredImageKeys: { set: [] } },
      });
    },
  };
}
