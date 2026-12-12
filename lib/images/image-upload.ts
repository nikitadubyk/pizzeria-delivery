import imageCompression from "browser-image-compression";
import { genUploader } from "uploadthing/client";

import type { AddonPathParams, ProductPathParams } from "@/api-contracts";
import type { UploadRouter } from "@/app/api/admin/uploads/core";
import { getRestaurantToken } from "@/store/auth/restaurant-auth-storage";
import { API_BASE_URL, URL } from "@/store/api/config";

import {
  IMAGE_COMPRESSION_MAX_DIMENSION,
  IMAGE_COMPRESSION_MAX_SIZE_MB,
} from "./config";
import type { UploadImageOptions } from "./types";

const { uploadFiles } = genUploader<UploadRouter>({
  url: `${API_BASE_URL}${URL.RESTAURANT_UPLOADS}`,
});

export async function uploadCatalogImage(
  target: ProductPathParams | AddonPathParams,
  { file, signal, onCompressionProgress, onUploadProgress }: UploadImageOptions
): Promise<void> {
  const token = getRestaurantToken();
  if (!token) throw new Error("Сессия ресторана завершена");
  if (!file.type.startsWith("image/")) {
    throw new Error("Можно загружать только изображения");
  }

  const compressedFile = await imageCompression(file, {
    maxSizeMB: IMAGE_COMPRESSION_MAX_SIZE_MB,
    maxWidthOrHeight: IMAGE_COMPRESSION_MAX_DIMENSION,
    useWebWorker: true,
    initialQuality: 0.82,
    preserveExif: false,
    onProgress: onCompressionProgress,
    signal,
  });
  const options = {
    files: [compressedFile],
    headers: { Authorization: `Bearer ${token}` },
    onUploadProgress: ({ progress }: { progress: number }) =>
      onUploadProgress?.(progress),
    signal,
  };

  const [uploadedFile] =
    "productId" in target
      ? await uploadFiles("productImage", { ...options, input: target })
      : await uploadFiles("addonImage", { ...options, input: target });
  if (!uploadedFile?.serverData?.imageUrl) {
    throw new Error("Сервер не вернул ссылку на загруженное изображение");
  }
}
