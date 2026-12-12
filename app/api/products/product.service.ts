import type {
  CreateProductRequest,
  ProductMoveRequest,
  ProductVariantRequest,
  UpdateProductRequest,
} from "@/api-contracts";
import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import { getOffsetPagination } from "@/app/api/common/list-query";
import { Prisma } from "@/app/generated/prisma/client";
import { getRestaurantDb } from "@/lib/prisma";
import { PRODUCT_VARIANTS_REQUIRED_MESSAGE } from "@/lib/validation/catalog";

import { catalogImageStorage } from "@/lib/images/image-storage";
import type { ManagedImageStorage, StoredImage } from "@/lib/images/types";
import {
  findCategoryProductPositions,
  getNextProductSortOrder,
  getProductMoveChanges,
  productOrder,
  withProductOrderTransaction,
  writeProductPositions,
} from "./product-order";
import { productInclude } from "./product.projection";
import {
  productVariantService,
  type ProductVariantService,
} from "./product-variant.service";
import type {
  ProductPage,
  ProductRepository,
  ProductWithCategory,
  ProductAddonWrite,
  ProductRemovableIngredientWrite,
  ResolvedProductListQuery,
} from "./types";

export type { ProductRepository } from "./types";

export class ProductServiceError extends ApiError {
  constructor(message: string, status: HttpStatus) {
    super(message, status);
    this.name = "ProductServiceError";
  }
}

function assertNonEmptyVariants(
  variants: readonly ProductVariantRequest[] | undefined
): void {
  if (variants?.length === 0) {
    throw new ProductServiceError(
      PRODUCT_VARIANTS_REQUIRED_MESSAGE,
      HttpStatus.BAD_REQUEST
    );
  }
}

const mapRepositoryError = (error: unknown): never => {
  if (error instanceof ProductServiceError || error instanceof ApiError) {
    throw error;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") {
      throw new ProductServiceError("Продукт не найден", HttpStatus.NOT_FOUND);
    }

    if (error.code === "P2003") {
      throw new ProductServiceError(
        "Категория, ингредиент или добавка продукта не найдены",
        HttpStatus.BAD_REQUEST
      );
    }
  }

  throw error;
};

export class ProductService {
  constructor(
    private readonly repository: ProductRepository,
    private readonly imageStorage: Pick<ManagedImageStorage, "delete">,
    private readonly variantService: ProductVariantService = productVariantService
  ) {}

  getPage(
    restaurantId: string,
    query: ResolvedProductListQuery
  ): Promise<ProductPage> {
    return this.repository.findPage(restaurantId, query);
  }

  async getById(
    restaurantId: string,
    productId: string
  ): Promise<ProductWithCategory> {
    const product = await this.repository.findById(restaurantId, productId);
    if (!product) {
      throw new ProductServiceError("Продукт не найден", HttpStatus.NOT_FOUND);
    }

    return product;
  }

  async create(
    restaurantId: string,
    input: CreateProductRequest
  ): Promise<ProductWithCategory> {
    assertNonEmptyVariants(input.variants);
    await this.assertCategoryExists(restaurantId, input.categoryId);
    const { variants, removableIngredientIds, addonIds, ...productData } =
      input;
    const removableIngredients = this.prepareRemovableIngredients(
      removableIngredientIds ?? []
    );
    const addons = this.prepareAddons(addonIds ?? []);
    await Promise.all([
      this.assertIngredientsExist(restaurantId, removableIngredientIds ?? []),
      this.assertAddonsExist(restaurantId, addonIds ?? []),
    ]);

    try {
      return await this.repository.create(
        restaurantId,
        productData,
        this.variantService.prepareForCreate(variants),
        removableIngredients,
        addons
      );
    } catch (error) {
      return mapRepositoryError(error);
    }
  }

  async update(
    restaurantId: string,
    productId: string,
    input: UpdateProductRequest
  ): Promise<ProductWithCategory> {
    assertNonEmptyVariants(input.variants);
    await this.getById(restaurantId, productId);
    if (input.categoryId !== undefined) {
      await this.assertCategoryExists(restaurantId, input.categoryId);
    }

    const { variants, removableIngredientIds, addonIds, ...productData } =
      input;
    const removableIngredients =
      removableIngredientIds === undefined
        ? undefined
        : this.prepareRemovableIngredients(removableIngredientIds);
    const addons =
      addonIds === undefined ? undefined : this.prepareAddons(addonIds);
    await Promise.all([
      this.assertIngredientsExist(restaurantId, removableIngredientIds ?? []),
      this.assertAddonsExist(restaurantId, addonIds ?? []),
    ]);

    try {
      return await this.repository.update(
        restaurantId,
        productId,
        productData,
        variants ? this.variantService.prepareForUpdate(variants) : undefined,
        removableIngredients,
        addons
      );
    } catch (error) {
      return mapRepositoryError(error);
    }
  }

  async updateAvailability(
    restaurantId: string,
    productId: string,
    isAvailable: boolean
  ): Promise<ProductWithCategory> {
    try {
      return await this.repository.updateAvailability(
        restaurantId,
        productId,
        isAvailable
      );
    } catch (error) {
      return mapRepositoryError(error);
    }
  }

  async move(
    restaurantId: string,
    productId: string,
    input: ProductMoveRequest
  ): Promise<void> {
    try {
      await this.repository.move(restaurantId, productId, input);
    } catch (error) {
      mapRepositoryError(error);
    }
  }

  async attachUploadedImage(
    restaurantId: string,
    productId: string,
    image: StoredImage
  ): Promise<ProductWithCategory> {
    let current: ProductWithCategory;
    try {
      current = await this.getById(restaurantId, productId);
    } catch (error) {
      await this.deleteImageQuietly(image.key);
      return mapRepositoryError(error);
    }

    try {
      const product = await this.repository.update(restaurantId, productId, {
        imageUrl: image.url,
        imageKey: image.key,
      });
      if (current.imageKey && current.imageKey !== image.key) {
        await this.deleteImageQuietly(current.imageKey);
      }
      return product;
    } catch (error) {
      await this.deleteImageQuietly(image.key);
      return mapRepositoryError(error);
    }
  }

  async removeImage(
    restaurantId: string,
    productId: string
  ): Promise<ProductWithCategory> {
    const current = await this.getById(restaurantId, productId);
    if (!current.imageUrl && !current.imageKey) return current;

    try {
      const product = await this.repository.update(restaurantId, productId, {
        imageUrl: null,
        imageKey: null,
      });
      if (current.imageKey) await this.deleteImageQuietly(current.imageKey);
      return product;
    } catch (error) {
      return mapRepositoryError(error);
    }
  }

  async delete(
    restaurantId: string,
    productId: string
  ): Promise<ProductWithCategory> {
    try {
      const product = await this.repository.delete(restaurantId, productId);
      if (product.imageKey) await this.deleteImageQuietly(product.imageKey);
      return product;
    } catch (error) {
      return mapRepositoryError(error);
    }
  }

  private async assertCategoryExists(
    restaurantId: string,
    categoryId: string
  ): Promise<void> {
    if (!(await this.repository.categoryExists(restaurantId, categoryId))) {
      throw new ProductServiceError(
        "Категория продукта не найдена",
        HttpStatus.BAD_REQUEST
      );
    }
  }

  private async assertIngredientsExist(
    restaurantId: string,
    ingredientIds: readonly string[]
  ): Promise<void> {
    if (ingredientIds.length === 0) return;

    if (
      (await this.repository.ingredientsCount(restaurantId, ingredientIds)) !==
      ingredientIds.length
    ) {
      throw new ProductServiceError(
        "Один или несколько ингредиентов не найдены",
        HttpStatus.BAD_REQUEST
      );
    }
  }

  private async assertAddonsExist(
    restaurantId: string,
    addonIds: readonly string[]
  ): Promise<void> {
    if (addonIds.length === 0) return;

    if (
      (await this.repository.addonsCount(restaurantId, addonIds)) !==
      addonIds.length
    ) {
      throw new ProductServiceError(
        "Одна или несколько добавок не найдены",
        HttpStatus.BAD_REQUEST
      );
    }
  }

  private prepareRemovableIngredients(
    ingredientIds: readonly string[]
  ): ProductRemovableIngredientWrite[] {
    return ingredientIds.map((ingredientId) => ({ ingredientId }));
  }

  private prepareAddons(addonIds: readonly string[]): ProductAddonWrite[] {
    return addonIds.map((addonId) => ({ addonId }));
  }

  private async deleteImageQuietly(key: string): Promise<void> {
    try {
      await this.imageStorage.delete(key);
    } catch (error) {
      // The database is already consistent. Log cleanup failures for retry by a
      // future maintenance job instead of making a successful mutation appear failed.
      console.error(`Unable to delete UploadThing file ${key}`, error);
    }
  }
}

const productRepository: ProductRepository = {
  findPage: async (
    restaurantId,
    { page, limit, search, categoryId, groupByCategory, isAvailable }
  ) => {
    const db = getRestaurantDb(restaurantId);
    const where: Prisma.ProductWhereInput = {
      categoryId,
      isAvailable,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
              {
                baseComposition: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            ],
          }
        : {}),
    };
    const { skip, take } = getOffsetPagination({ page, limit });
    const includeNeighbors =
      groupByCategory && !search && isAvailable === undefined;
    const leadingRows = includeNeighbors && skip > 0 ? 1 : 0;
    const [rows, total] = await db.$transaction([
      db.product.findMany({
        where,
        include: productInclude,
        orderBy: groupByCategory
          ? [
              { category: { sortOrder: "asc" } },
              { categoryId: "asc" },
              ...productOrder,
            ]
          : productOrder,
        skip: skip - leadingRows,
        take: take + leadingRows + (includeNeighbors ? 1 : 0),
      }),
      db.product.count({ where }),
    ]);

    if (!includeNeighbors) return { items: rows, total };

    const items = rows.slice(leadingRows, leadingRows + take);
    const before = leadingRows ? rows[0] : undefined;
    const after = rows[leadingRows + take];
    return {
      items,
      total,
      pageNeighbors: {
        beforeProductId:
          before && before.categoryId === items[0]?.categoryId
            ? before.id
            : null,
        afterProductId:
          after && after.categoryId === items.at(-1)?.categoryId
            ? after.id
            : null,
      },
    };
  },
  findById: async (restaurantId, productId) => {
    const db = getRestaurantDb(restaurantId);
    return db.product.findUnique({
      where: { id: productId },
      include: productInclude,
    });
  },
  categoryExists: async (restaurantId, categoryId) => {
    const db = getRestaurantDb(restaurantId);
    return Boolean(
      await db.category.findUnique({
        where: { id: categoryId },
        select: { id: true },
      })
    );
  },
  ingredientsCount: async (restaurantId, ingredientIds) =>
    getRestaurantDb(restaurantId).ingredient.count({
      where: { id: { in: [...ingredientIds] } },
    }),
  addonsCount: async (restaurantId, addonIds) =>
    getRestaurantDb(restaurantId).addon.count({
      where: { id: { in: [...addonIds] } },
    }),
  create: async (
    restaurantId,
    data,
    variants,
    removableIngredients,
    addons
  ) => {
    return withProductOrderTransaction(restaurantId, async (db) =>
      db.product.create({
        data: {
          ...data,
          sortOrder:
            data.sortOrder ??
            (await getNextProductSortOrder(db, data.categoryId)),
          restaurantId,
          variants: {
            create: productVariantService.createForNewProduct(variants),
          },
          removableIngredients: {
            create: [...removableIngredients],
          },
          addons: {
            create: [...addons],
          },
        },
        include: productInclude,
      })
    );
  },
  update: async (
    restaurantId,
    productId,
    data,
    variants,
    removableIngredients,
    addons
  ) => {
    const { categoryId, ...productData } = data;
    const existingVariants = variants?.filter((variant) => variant.id) ?? [];
    const newVariants = variants?.filter((variant) => !variant.id) ?? [];
    const existingVariantIds = existingVariants.map((variant) => variant.id!);

    const save = (
      db: Pick<ReturnType<typeof getRestaurantDb>, "product">,
      sortOrder?: number
    ) =>
      db.product.update({
        where: { id: productId },
        data: {
          ...productData,
          sortOrder,
          ...(categoryId
            ? {
                category: {
                  connect: {
                    restaurantId_id: { restaurantId, id: categoryId },
                  },
                },
              }
            : {}),
          ...(variants
            ? {
                variants: {
                  deleteMany:
                    existingVariantIds.length > 0
                      ? { id: { notIn: existingVariantIds } }
                      : {},
                  update: existingVariants.map(({ id, ...variant }) => ({
                    where: { id },
                    data: variant,
                  })),
                  create: productVariantService.createForExistingProduct(
                    restaurantId,
                    newVariants
                  ),
                },
              }
            : {}),
          ...(removableIngredients
            ? {
                removableIngredients: {
                  deleteMany: {},
                  create: [...removableIngredients],
                },
              }
            : {}),
          ...(addons
            ? {
                addons: {
                  deleteMany: {},
                  create: [...addons],
                },
              }
            : {}),
        },
        include: productInclude,
      });

    if (categoryId === undefined && productData.sortOrder === undefined) {
      return save(getRestaurantDb(restaurantId));
    }

    return withProductOrderTransaction(restaurantId, async (db) => {
      if (categoryId === undefined || productData.sortOrder !== undefined) {
        return save(db, productData.sortOrder);
      }

      const current = await db.product.findUniqueOrThrow({
        where: { id: productId },
        select: { categoryId: true },
      });
      const sortOrder =
        current.categoryId === categoryId
          ? undefined
          : await getNextProductSortOrder(db, categoryId);
      return save(db, sortOrder);
    });
  },
  move: async (restaurantId, productId, input) => {
    await withProductOrderTransaction(restaurantId, async (db) => {
      const product = await db.product.findUniqueOrThrow({
        where: { id: productId },
        select: { categoryId: true },
      });
      const positions = await findCategoryProductPositions(
        db,
        product.categoryId
      );
      const changes = getProductMoveChanges(positions, productId, input);
      await writeProductPositions(db, changes);
    });
  },
  updateAvailability: async (restaurantId, productId, isAvailable) => {
    const db = getRestaurantDb(restaurantId);
    return db.product.update({
      where: { id: productId },
      data: { isAvailable },
      include: productInclude,
    });
  },
  delete: async (restaurantId, productId) => {
    const db = getRestaurantDb(restaurantId);
    return db.product.delete({
      where: { id: productId },
      include: productInclude,
    });
  },
};

export const productService = new ProductService(
  productRepository,
  catalogImageStorage
);
