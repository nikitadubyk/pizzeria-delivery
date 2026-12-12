import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import type { Product } from "@/app/generated/prisma/client";
import type { ManagedImageStorage } from "@/lib/images/types";
import type { ProductWithCategory } from "./types";

import { ProductService, type ProductRepository } from "./product.service";

const createProduct = (
  overrides: Partial<Product> = {}
): ProductWithCategory & Product => ({
  id: "product-id",
  restaurantId: "restaurant-id",
  categoryId: "category-id",
  name: "Маргарита",
  slug: "margarita",
  description: null,
  baseComposition: "Тесто, томаты, моцарелла",
  imageUrl: null,
  imageKey: null,
  imageRevision: 0,
  retiredImageKeys: [],
  badge: null,
  discountPercent: null,
  sortOrder: 10,
  isAvailable: false,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  category: { id: "category-id", name: "Пицца", isPublished: true },
  variants: [],
  removableIngredients: [],
  addons: [],
  ...overrides,
});

const createRepository = (
  overrides: Partial<ProductRepository> = {}
): ProductRepository => ({
  findPage: async () => ({ items: [], total: 0 }),
  findImage: async () => createProduct(),
  reserveImageUpload: async () => 1,
  updateImage: async () => null,
  clearRetiredImages: async () => {},
  findById: async () => createProduct(),
  categoryExists: async () => true,
  ingredientsCount: async () => 0,
  addonsCount: async () => 0,
  create: async (_restaurantId, data) => createProduct(data),
  update: async (_restaurantId, _productId, data) => createProduct(data),
  updateAvailability: async (_restaurantId, _productId, isAvailable) =>
    createProduct({ isAvailable }),
  move: async () => undefined,
  delete: async () => createProduct(),
  ...overrides,
});

const createImageStorage = (
  overrides: Partial<ManagedImageStorage> = {}
): ManagedImageStorage => ({
  delete: async () => undefined,
  deleteMany: async () => {},
  ...overrides,
});

describe("ProductService", () => {
  it("rejects a category outside the authenticated restaurant", async () => {
    const service = new ProductService(
      createRepository({ categoryExists: async () => false }),
      createImageStorage()
    );

    await assert.rejects(
      service.create("restaurant-id", {
        categoryId: "other-restaurant-category",
        name: "Маргарита",
        variants: [{ price: 57_900 }],
      }),
      (error: unknown) =>
        error instanceof ApiError && error.status === HttpStatus.BAD_REQUEST
    );
  });

  it("creates a product without handling image bytes", async () => {
    const calls: string[] = [];
    const service = new ProductService(
      createRepository({
        create: async (restaurantId, data, variants) => {
          calls.push(
            `create:${restaurantId}:${data.name}:${variants[0].price}:${variants[0].sortOrder}`
          );
          return createProduct(data);
        },
      }),
      createImageStorage()
    );

    const product = await service.create("restaurant-id", {
      categoryId: "category-id",
      name: "Маргарита",
      variants: [{ price: 57_900 }],
    });

    assert.equal(product.imageUrl, null);
    assert.deepEqual(calls, ["create:restaurant-id:Маргарита:57900:0"]);
  });

  it("rejects ingredient ids outside the authenticated restaurant", async () => {
    const service = new ProductService(
      createRepository({ ingredientsCount: async () => 0 }),
      createImageStorage()
    );

    await assert.rejects(
      service.create("restaurant-id", {
        categoryId: "category-id",
        name: "Маргарита",
        variants: [{ price: 57_900 }],
        removableIngredientIds: ["other-restaurant-ingredient"],
      }),
      (error: unknown) =>
        error instanceof ApiError && error.status === HttpStatus.BAD_REQUEST
    );
  });

  it("rejects add-on ids outside the authenticated restaurant", async () => {
    const service = new ProductService(
      createRepository({ addonsCount: async () => 0 }),
      createImageStorage()
    );

    await assert.rejects(
      service.create("restaurant-id", {
        categoryId: "category-id",
        name: "Маргарита",
        variants: [{ price: 57_900 }],
        addonIds: ["other-restaurant-addon"],
      }),
      (error: unknown) =>
        error instanceof ApiError && error.status === HttpStatus.BAD_REQUEST
    );
  });

  it("prepares removable ingredients and add-ons for product creation", async () => {
    const received: unknown[][] = [];
    const service = new ProductService(
      createRepository({
        ingredientsCount: async () => 1,
        addonsCount: async () => 1,
        create: async (
          _restaurantId,
          data,
          _variants,
          removableIngredients,
          addons
        ) => {
          received.push([[...removableIngredients], [...addons]]);
          return createProduct(data);
        },
      }),
      createImageStorage()
    );

    await service.create("restaurant-id", {
      categoryId: "category-id",
      name: "Маргарита",
      variants: [{ price: 57_900 }],
      removableIngredientIds: ["mozzarella"],
      addonIds: ["extra-cheese"],
    });

    assert.deepEqual(received, [
      [[{ ingredientId: "mozzarella" }], [{ addonId: "extra-cheese" }]],
    ]);
  });

  it("updates removable ingredients and add-ons independently", async () => {
    const received: unknown[][] = [];
    const service = new ProductService(
      createRepository({
        ingredientsCount: async () => 1,
        addonsCount: async () => 1,
        update: async (
          _restaurantId,
          _productId,
          data,
          _variants,
          removableIngredients,
          addons
        ) => {
          received.push([data, removableIngredients, addons]);
          return createProduct(data);
        },
      }),
      createImageStorage()
    );

    await service.update("restaurant-id", "product-id", {
      addonIds: ["extra-cheese"],
    });
    await service.update("restaurant-id", "product-id", {
      removableIngredientIds: ["mozzarella"],
    });

    assert.deepEqual(received, [
      [{}, undefined, [{ addonId: "extra-cheese" }]],
      [{}, [{ ingredientId: "mozzarella" }], undefined],
    ]);
  });

  it("preserves variant ids and derives their order during update", async () => {
    const calls: string[] = [];
    const service = new ProductService(
      createRepository({
        update: async (_restaurantId, _productId, _data, variants) => {
          calls.push(
            variants
              ?.map(
                (variant) =>
                  `${variant.id ?? "new"}:${variant.name}:${variant.sortOrder}`
              )
              .join(",") ?? "unchanged"
          );
          return createProduct();
        },
      }),
      createImageStorage()
    );

    await service.update("restaurant-id", "product-id", {
      variants: [
        { id: "variant-30", name: "30 см", price: 57_900 },
        { name: "40 см", price: 79_900 },
      ],
    });

    assert.deepEqual(calls, ["variant-30:30 см:0,new:40 см:1"]);
  });

  it("rejects saving a product with an empty variant list", async () => {
    const service = new ProductService(
      createRepository({
        create: async () => assert.fail("Product creation must not run"),
        update: async () => assert.fail("Product update must not run"),
      }),
      createImageStorage()
    );

    await assert.rejects(
      service.create("restaurant-id", {
        categoryId: "category-id",
        name: "Маргарита",
        variants: [],
      }),
      /Добавьте хотя бы один вариант с ценой/
    );
    await assert.rejects(
      service.update("restaurant-id", "product-id", { variants: [] }),
      /Добавьте хотя бы один вариант с ценой/
    );
  });

  it("updates only product availability inside the authenticated restaurant", async () => {
    const calls: unknown[][] = [];
    const service = new ProductService(
      createRepository({
        updateAvailability: async (restaurantId, productId, isAvailable) => {
          calls.push([restaurantId, productId, isAvailable]);
          return createProduct({ isAvailable });
        },
      }),
      createImageStorage()
    );

    const product = await service.updateAvailability(
      "restaurant-id",
      "product-id",
      false
    );

    assert.equal(product.isAvailable, false);
    assert.deepEqual(calls, [["restaurant-id", "product-id", false]]);
  });

  it("updates product fields without loading the complete product first", async () => {
    const service = new ProductService(
      createRepository({
        findById: async () => assert.fail("Unexpected product read"),
      }),
      createImageStorage()
    );
    const product = await service.update("restaurant-id", "product-id", {
      name: "Новое название",
    });
    assert.equal(product.name, "Новое название");
  });

  it("reconciles an ambiguous upload, cleans old files and tolerates callback retries", async () => {
    let current = createProduct({ imageKey: "old", imageRevision: 1 });
    const deleted: string[] = [];
    const service = new ProductService(
      createRepository({
        findImage: async () => current,
        updateImage: async (_restaurant, _product, revision, image, old) => {
          assert.equal(revision, 1);
          assert.equal(old, "old");
          current = createProduct({
            imageKey: image!.key,
            imageRevision: 2,
            retiredImageKeys: ["old"],
          });
          throw new Error("response lost");
        },
        clearRetiredImages: async () => {
          current.retiredImageKeys = [];
        },
      }),
      createImageStorage({
        deleteMany: async (keys) => {
          deleted.push(...keys);
        },
      })
    );
    for (let i = 0; i < 2; i++) {
      const saved = await service.images.attachUploadedImage(
        "restaurant-id",
        "product-id",
        1,
        { key: "new", url: "url" }
      );
      assert.equal(saved.imageKey, "new");
    }
    assert.deepEqual(deleted, ["old"]);
  });

  it("rejects stale image removal and discards late callbacks including deleted products", async () => {
    const deleted: string[] = [];
    const service = new ProductService(
      createRepository({
        findImage: async (_, id) =>
          id === "missing" ? null : createProduct({ imageRevision: 3 }),
        updateImage: async () => assert.fail("Unexpected image write"),
      }),
      createImageStorage({
        delete: async (key) => {
          deleted.push(key);
        },
      })
    );
    await assert.rejects(service.images.removeImage("r", "p", 1), {
      status: 409,
    });
    for (const id of ["p", "missing"])
      await assert.rejects(
        service.images.attachUploadedImage("r", id, 1, { key: id, url: "url" }),
        { status: id === "p" ? 409 : 404 }
      );
    assert.deepEqual(deleted, ["p", "missing"]);
  });

  it("deletes active and retired files after product deletion", async () => {
    const deleted: string[] = [];
    const service = new ProductService(
      createRepository({
        delete: async () =>
          createProduct({ imageKey: "new", retiredImageKeys: ["old"] }),
      }),
      createImageStorage({
        deleteMany: async (keys) => {
          deleted.push(...keys);
        },
      })
    );
    await service.delete("r", "p");
    assert.deepEqual(deleted, ["old", "new"]);
  });
});
