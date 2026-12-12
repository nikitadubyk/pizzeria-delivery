import { PRODUCT_IMAGE_MIME_TYPES } from "@/api-contracts";
import { addonService } from "@/app/api/addons/addon.service";
import { addonPathParamsSchema } from "@/app/api/addons/addon.validation";
import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import { productService } from "@/app/api/products/product.service";
import { RESTAURANT_PERMISSION } from "@/lib/auth/restaurant-permissions";
import * as yup from "yup";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

import { requireRestaurantPermission } from "../require-permission";

const upload = createUploadthing();
const imageMimeTypes = new Set<string>(PRODUCT_IMAGE_MIME_TYPES);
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

const productImageInputSchema = yup.object({
  productId: yup.string().trim().required("Идентификатор продукта обязателен"),
});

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
  if (files.length !== 1 || !imageMimeTypes.has(files[0]?.type ?? "")) {
    throw new UploadThingError({
      code: "BAD_REQUEST",
      message: "Поддерживаются изображения JPG, PNG и WebP",
    });
  }
  const identity = await requireRestaurantPermission(
    request,
    RESTAURANT_PERMISSION.MENU_MANAGE
  );
  return identity.restaurant.id;
}

export const uploadRouter = {
  productImage: upload(imageRouteConfig, { awaitServerData: true })
    .input(productImageInputSchema)
    .middleware(async ({ req, input, files }) => {
      try {
        const restaurantId = await authorizeImageUpload(req, files);
        await productService.getById(restaurantId, input.productId);

        return {
          productId: input.productId,
          restaurantId,
        };
      } catch (error) {
        throw toUploadThingError(error);
      }
    })
    .onUploadError(logUploadError)
    .onUploadComplete(async ({ metadata, file }) => {
      try {
        const product = await productService.attachUploadedImage(
          metadata.restaurantId,
          metadata.productId,
          { key: file.key, url: file.ufsUrl }
        );

        return { imageUrl: product.imageUrl };
      } catch (error) {
        throw toUploadThingError(error);
      }
    }),
  addonImage: upload(imageRouteConfig, { awaitServerData: true })
    .input(addonPathParamsSchema)
    .middleware(async ({ req, input, files }) => {
      try {
        const restaurantId = await authorizeImageUpload(req, files);
        const imageRevision = await addonService.reserveImageUpload(
          restaurantId,
          input.addonId
        );
        return { restaurantId, addonId: input.addonId, imageRevision };
      } catch (error) {
        throw toUploadThingError(error);
      }
    })
    .onUploadError(logUploadError)
    .onUploadComplete(async ({ metadata, file }) => {
      try {
        const addon = await addonService.attachUploadedImage(
          metadata.restaurantId,
          metadata.addonId,
          metadata.imageRevision,
          { key: file.key, url: file.ufsUrl }
        );
        return { imageUrl: addon.imageUrl };
      } catch (error) {
        throw toUploadThingError(error);
      }
    }),
} satisfies FileRouter;

export type UploadRouter = typeof uploadRouter;
