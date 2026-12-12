import {
  requireRecord,
  withRepositoryErrors,
} from "@/app/api/common/repository-errors";
import type {
  CreateProductRequest,
  ProductMoveRequest,
  ProductVariantRequest,
  UpdateProductRequest,
} from "@/api-contracts";
import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import { PRODUCT_VARIANTS_REQUIRED_MESSAGE } from "@/lib/validation/catalog";
import { catalogImageStorage } from "@/lib/images/image-storage";
import { CatalogImageService } from "@/lib/images/image-service";
import type { ManagedImageStorage } from "@/lib/images/types";
import { prepareNewVariants, prepareVariantUpdates } from "./product-variant";
import type {
  ProductPage,
  ProductImage,
  ProductAvailability,
  ProductRepository,
  ProductWithCategory,
  ResolvedProductListQuery,
} from "./types";
import { productRepository } from "./product.repository";
export type { ProductRepository } from "./types";

function assertNonEmptyVariants(
  variants: readonly ProductVariantRequest[] | undefined
): void {
  if (variants?.length === 0) {
    throw new ApiError(
      PRODUCT_VARIANTS_REQUIRED_MESSAGE,
      HttpStatus.BAD_REQUEST
    );
  }
}

export class ProductService {
  constructor(
    private readonly repository: ProductRepository,
    imageStorage: ManagedImageStorage
  ) {
    this.images = new CatalogImageService(
      "product",
      repository,
      repository.findImage,
      imageStorage
    );
  }
  readonly images: CatalogImageService<ProductImage>;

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
    return requireRecord(
      "product",
      await this.repository.findById(restaurantId, productId)
    );
  }

  async create(
    restaurantId: string,
    input: CreateProductRequest
  ): Promise<ProductWithCategory> {
    const { variants } = input;
    const { productData, removableIngredients, addons } =
      await this.prepareSelections(restaurantId, input);

    return withRepositoryErrors("product", () =>
      this.repository.create(
        restaurantId,
        productData,
        prepareNewVariants(variants),
        removableIngredients ?? [],
        addons ?? []
      )
    );
  }

  async update(
    restaurantId: string,
    productId: string,
    input: UpdateProductRequest
  ): Promise<ProductWithCategory> {
    const { variants } = input;
    const { productData, removableIngredients, addons } =
      await this.prepareSelections(restaurantId, input);

    return withRepositoryErrors("product", () =>
      this.repository.update(
        restaurantId,
        productId,
        productData,
        variants ? prepareVariantUpdates(variants) : undefined,
        removableIngredients,
        addons
      )
    );
  }

  async updateAvailability(
    restaurantId: string,
    productId: string,
    isAvailable: boolean
  ): Promise<ProductAvailability> {
    return withRepositoryErrors("product", () =>
      this.repository.updateAvailability(restaurantId, productId, isAvailable)
    );
  }

  async move(
    restaurantId: string,
    productId: string,
    input: ProductMoveRequest
  ): Promise<void> {
    return withRepositoryErrors("product", () =>
      this.repository.move(restaurantId, productId, input)
    );
  }

  async delete(
    restaurantId: string,
    productId: string
  ): Promise<ProductWithCategory> {
    return withRepositoryErrors("product", async () => {
      const product = await this.repository.delete(restaurantId, productId);
      await this.images.deleteFiles(product);
      return product;
    });
  }

  private async assertCategoryExists(
    restaurantId: string,
    categoryId: string
  ): Promise<void> {
    if (!(await this.repository.categoryExists(restaurantId, categoryId))) {
      throw new ApiError(
        "Категория продукта не найдена",
        HttpStatus.BAD_REQUEST
      );
    }
  }

  private async prepareSelections<T extends UpdateProductRequest>(
    restaurantId: string,
    input: T
  ) {
    const { variants, removableIngredientIds, addonIds, ...productData } =
      input;
    const { categoryId } = productData;
    assertNonEmptyVariants(variants);
    await Promise.all([
      categoryId === undefined
        ? undefined
        : this.assertCategoryExists(restaurantId, categoryId),
      this.assertReferences(
        restaurantId,
        removableIngredientIds,
        "ingredientsCount",
        "Один или несколько ингредиентов не найдены"
      ),
      this.assertReferences(
        restaurantId,
        addonIds,
        "addonsCount",
        "Одна или несколько добавок не найдены"
      ),
    ]);
    return {
      productData,
      removableIngredients: removableIngredientIds?.map((ingredientId) => ({
        ingredientId,
      })),
      addons: addonIds?.map((addonId) => ({ addonId })),
    };
  }

  private async assertReferences(
    restaurantId: string,
    ids: readonly string[] | undefined,
    count: "ingredientsCount" | "addonsCount",
    message: string
  ): Promise<void> {
    if (
      ids?.length &&
      (await this.repository[count](restaurantId, ids)) !== ids.length
    ) {
      throw new ApiError(message, HttpStatus.BAD_REQUEST);
    }
  }
}

export const productService = new ProductService(
  productRepository,
  catalogImageStorage
);
