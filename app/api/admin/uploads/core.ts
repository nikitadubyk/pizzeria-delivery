import * as yup from "yup";
import { validateRequestData } from "@/app/api/common/validate-request";
import { PRODUCT_IMAGE_MIME_TYPES } from "@/api-contracts";
import { addonService } from "@/app/api/addons/addon.service";
import { addonPathParamsSchema } from "@/app/api/addons/addon.validation";
import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import { productService } from "@/app/api/products/product.service";
import { RESTAURANT_PERMISSION } from "@/lib/auth/restaurant-permissions";
import { productPathParamsSchema } from "@/app/api/products/product.validation";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

import { requireRestaurantPermission } from "../require-permission";

const upload = createUploadthing();
const invalidImage = "Поддерживаются изображения JPG, PNG и WebP";
const imageFilesSchema = yup
  .array()
  .of(
    yup.object({
      type: yup
        .string()
        .oneOf(PRODUCT_IMAGE_MIME_TYPES, invalidImage)
        .required(invalidImage),
    })
  )
  .length(1, invalidImage)
  .required(invalidImage)
  .strict();
const imageFileConfig = {
  maxFileSize: "4MB",
  maxFileCount: 1,
  minFileCount: 1,
  contentDisposition: "inline",
} as const;
const imageRouteConfig = Object.fromEntries(
  PRODUCT_IMAGE_MIME_TYPES.map((mimeType) => [mimeType, imageFileConfig])
);

function logUploadError({
  error,
  fileKey,
}: {
  error: unknown;
  fileKey: string;
}): void {
  console.error(`UploadThing failed to upload file ${fileKey}`, error);
}

const toUploadThingError = (error: unknown): UploadThingError => {
  if (error instanceof UploadThingError) return error;

  if (error instanceof ApiError) {
    let code: UploadThingError["code"];

    switch (error.status) {
      case HttpStatus.NOT_FOUND:
        code = "NOT_FOUND";
        break;
      case HttpStatus.BAD_REQUEST:
      case HttpStatus.CONFLICT:
        code = "BAD_REQUEST";
        break;
      case HttpStatus.PAYLOAD_TOO_LARGE:
        code = "TOO_LARGE";
        break;
      case HttpStatus.INTERNAL_SERVER_ERROR:
      case HttpStatus.BAD_GATEWAY:
        code = "INTERNAL_SERVER_ERROR";
        break;
      default:
        code = "FORBIDDEN";
    }

    return new UploadThingError({
      code,
      message: error.message,
      cause: error,
    });
  }

  return new UploadThingError({
    code: "INTERNAL_SERVER_ERROR",
    message: "Не удалось обработать загрузку изображения",
    cause: error,
  });
};

async function authorizeImageUpload(
  request: Request,
  files: readonly { type: string }[]
): Promise<string> {
  await validateRequestData(files, imageFilesSchema);
  const identity = await requireRestaurantPermission(
    request,
    RESTAURANT_PERMISSION.MENU_MANAGE
  );
  return identity.restaurant.id;
}

async function handleUpload<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    throw toUploadThingError(error);
  }
}

export const uploadRouter = {
  productImage: upload(imageRouteConfig, { awaitServerData: true })
    .input(productPathParamsSchema)
    .middleware(({ req, input, files }) =>
      handleUpload(async () => {
        const restaurantId = await authorizeImageUpload(req, files);
        const imageRevision = await productService.images.reserveImageUpload(
          restaurantId,
          input.productId
        );
        return { productId: input.productId, restaurantId, imageRevision };
      })
    )
    .onUploadError(logUploadError)
    .onUploadComplete(({ metadata, file }) =>
      handleUpload(async () => {
        const product = await productService.images.attachUploadedImage(
          metadata.restaurantId,
          metadata.productId,
          metadata.imageRevision,
          { key: file.key, url: file.ufsUrl }
        );

        return { imageUrl: product.imageUrl };
      })
    ),
  addonImage: upload(imageRouteConfig, { awaitServerData: true })
    .input(addonPathParamsSchema)
    .middleware(({ req, input, files }) =>
      handleUpload(async () => {
        const restaurantId = await authorizeImageUpload(req, files);
        const imageRevision = await addonService.images.reserveImageUpload(
          restaurantId,
          input.addonId
        );
        return { restaurantId, addonId: input.addonId, imageRevision };
      })
    )
    .onUploadError(logUploadError)
    .onUploadComplete(({ metadata, file }) =>
      handleUpload(async () => {
        const addon = await addonService.images.attachUploadedImage(
          metadata.restaurantId,
          metadata.addonId,
          metadata.imageRevision,
          { key: file.key, url: file.ufsUrl }
        );
        return { imageUrl: addon.imageUrl };
      })
    ),
} satisfies FileRouter;

export type UploadRouter = typeof uploadRouter;
