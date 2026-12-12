export type UploadImageOptions = {
  file: File;
  signal?: AbortSignal;
  onCompressionProgress?: (progress: number) => void;
  onUploadProgress?: (progress: number) => void;
};

export type StoredImage = { key: string; url: string };

export interface ManagedImageStorage {
  delete(key: string): Promise<void>;
  deleteMany(keys: readonly string[]): Promise<void>;
}

export type ImageKeys = { imageKey: string | null; retiredImageKeys: string[] };
export type ImageRecord = ImageKeys & {
  restaurantId: string;
  id: string;
  imageRevision: number;
  imageUrl: string | null;
};
export interface ImageRepository<T extends ImageRecord> {
  reserveImageUpload(restaurantId: string, id: string): Promise<number>;
  updateImage(
    restaurantId: string,
    id: string,
    expectedRevision: number,
    image: StoredImage | null,
    previousKey: string | null
  ): Promise<T | null>;
  clearRetiredImages(
    restaurantId: string,
    id: string,
    deletedKeys: string[]
  ): Promise<void>;
}
