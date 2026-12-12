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
