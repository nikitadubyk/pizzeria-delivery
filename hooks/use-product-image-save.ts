"use client";

import { productTags } from "@/store/api/entity-tags";
import { useState } from "react";

import { uploadCatalogImage } from "@/lib/images/image-upload";
import { normalizeImageProgress } from "@/lib/images/progress";
import {
  productsApi,
  useRemoveProductImageMutation,
} from "@/store/api/products.api";
import { useAppDispatch } from "@/store/hooks";

type SaveProductImageOptions = {
  image: File | null;
  productId: string;
  removeImageRevision: number | null;
};

export function useProductImageSave() {
  const dispatch = useAppDispatch();
  const [removeProductImage, { isLoading: isRemovingImage }] =
    useRemoveProductImageMutation();
  const [uploadStage, setUploadStage] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const saveProductImage = async ({
    image,
    productId,
    removeImageRevision,
  }: SaveProductImageOptions) => {
    try {
      if (image) {
        setUploadProgress(0);
        setUploadStage("Сжатие изображения");
        await uploadCatalogImage(
          { productId },
          {
            file: image,
            onCompressionProgress: (progress) => {
              setUploadStage("Сжатие изображения");
              setUploadProgress(normalizeImageProgress(progress));
            },
            onUploadProgress: (progress) => {
              setUploadStage("Загрузка изображения");
              setUploadProgress(normalizeImageProgress(progress));
            },
          }
        );
        dispatch(
          productsApi.util.invalidateTags([productTags.item(productId)])
        );
      } else if (removeImageRevision !== null) {
        await removeProductImage({
          productId,
          imageRevision: removeImageRevision,
        }).unwrap();
      }
    } finally {
      setUploadStage(null);
      setUploadProgress(0);
    }
  };

  return {
    isSavingImage: isRemovingImage || uploadStage !== null,
    saveProductImage,
    uploadProgress,
    uploadStage,
  };
}
