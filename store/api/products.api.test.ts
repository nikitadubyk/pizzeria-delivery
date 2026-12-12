import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { InternalAxiosRequestConfig } from "axios";

import { setRestaurantToken } from "@/store/slices/restaurant-auth.slice";
import { makeStore } from "@/store/store";

import { categoriesApi } from "./categories.api";
import { productsApi } from "./products.api";
import { restaurantAuthApi, restaurantClient } from "./restaurant-auth.api";

const originalAdapter = restaurantClient.defaults.adapter;

afterEach(() => {
  restaurantClient.defaults.adapter = originalAdapter;
});

const response = (config: InternalAxiosRequestConfig, data: unknown) => ({
  config,
  data,
  status: 200,
  statusText: "OK",
  headers: {},
});

const product = {
  id: "product-id",
  restaurantId: "restaurant-id",
  categoryId: "category-id",
  category: { id: "category-id", name: "Пицца", isPublished: true },
  name: "Маргарита",
  description: "Томатный соус и сыр",
  baseComposition: "Моцарелла, томаты",
  imageUrl: null,
  sortOrder: 0,
  isAvailable: true,
  variants: [],
  addons: [],
  imageRevision: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("product RTK Query API", () => {
  it("loads a searched product page with the restaurant token", async () => {
    const store = makeStore();
    const calls: InternalAxiosRequestConfig[] = [];
    store.dispatch(setRestaurantToken("restaurant-token"));
    restaurantClient.defaults.adapter = async (config) => {
      calls.push(config);
      return response(config, {
        items: [product],
        pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
      });
    };

    try {
      const result = await store
        .dispatch(
          productsApi.endpoints.getProducts.initiate({
            page: 1,
            limit: 20,
            search: "маргарита",
          })
        )
        .unwrap();

      assert.equal(result.items[0].name, "Маргарита");
      assert.equal(calls[0].url, "/admin/products");
      assert.deepEqual(calls[0].params, {
        page: 1,
        limit: 20,
        search: "маргарита",
      });
      assert.equal(
        calls[0].headers.get("Authorization"),
        "Bearer restaurant-token"
      );
    } finally {
      store.dispatch(restaurantAuthApi.util.resetApiState());
    }
  });

  it("refreshes the product category when its visibility changes", async () => {
    const store = makeStore();
    const query = { page: 1, limit: 20 };
    let isPublished = true;
    store.dispatch(setRestaurantToken("restaurant-token"));
    restaurantClient.defaults.adapter = async (config) => {
      if (config.method === "patch") {
        isPublished = false;
        return response(config, { ...product.category, isPublished });
      }

      return response(config, {
        items: [{ ...product, category: { ...product.category, isPublished } }],
        pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
      });
    };

    try {
      const request = store.dispatch(
        productsApi.endpoints.getProducts.initiate(query)
      );
      assert.equal(
        (await request.unwrap()).items[0].category.isPublished,
        true
      );

      await store
        .dispatch(
          categoriesApi.endpoints.updateCategoryVisibility.initiate({
            categoryId: product.categoryId,
            data: { isPublished: false },
          })
        )
        .unwrap();
      await store.dispatch(
        productsApi.util.getRunningQueryThunk("getProducts", query)
      );

      const result = productsApi.endpoints.getProducts.select(query)(
        store.getState()
      );
      assert.equal(result.data?.items[0].category.isPublished, false);
    } finally {
      store.dispatch(restaurantAuthApi.util.resetApiState());
    }
  });

  it("reconciles availability without reloading detail or unfiltered lists", async () => {
    const store = makeStore();
    store.dispatch(setRestaurantToken("restaurant-token"));
    const query = { page: 1, limit: 20 },
      filtered = { ...query, isAvailable: true };
    const detail = { productId: product.id };
    const calls: string[] = [];
    restaurantClient.defaults.adapter = async (config) => {
      calls.push(config.method ?? "");
      if (config.method === "patch")
        return response(config, {
          id: product.id,
          isAvailable: false,
          updatedAt: "new",
        });
      return response(
        config,
        config.params?.page ? { items: [product] } : product
      );
    };
    try {
      await store
        .dispatch(productsApi.endpoints.getProduct.initiate(detail))
        .unwrap();
      for (const args of [query, filtered])
        await store
          .dispatch(productsApi.endpoints.getProducts.initiate(args))
          .unwrap();
      await store
        .dispatch(
          productsApi.endpoints.updateProductAvailability.initiate({
            ...detail,
            data: { isAvailable: false },
          })
        )
        .unwrap();
      await store.dispatch(
        productsApi.util.getRunningQueryThunk("getProducts", filtered)
      );
      assert.deepEqual(calls, ["get", "get", "get", "patch", "get"]);
      assert.equal(
        productsApi.endpoints.getProducts.select(query)(store.getState()).data
          ?.items[0].updatedAt,
        "new"
      );
      assert.equal(
        productsApi.endpoints.getProduct.select(detail)(store.getState()).data
          ?.isAvailable,
        false
      );
    } finally {
      store.dispatch(restaurantAuthApi.util.resetApiState());
    }
  });
  it("creates, reads, updates, and deletes a product", async () => {
    const store = makeStore();
    const calls: InternalAxiosRequestConfig[] = [];
    store.dispatch(setRestaurantToken("restaurant-token"));
    restaurantClient.defaults.adapter = async (config) => {
      calls.push(config);
      return response(config, product);
    };

    try {
      await store
        .dispatch(
          productsApi.endpoints.createProduct.initiate({
            categoryId: "category-id",
            name: "Маргарита",
            variants: [{ price: 57_900 }],
          })
        )
        .unwrap();
      const productRequest = store.dispatch(
        productsApi.endpoints.getProduct.initiate({ productId: "product-id" })
      );
      await productRequest.unwrap();
      productRequest.unsubscribe();
      await store
        .dispatch(
          productsApi.endpoints.updateProduct.initiate({
            productId: "product-id",
            data: { isAvailable: true },
          })
        )
        .unwrap();
      await store
        .dispatch(
          productsApi.endpoints.updateProductAvailability.initiate({
            productId: "product-id",
            data: { isAvailable: false },
          })
        )
        .unwrap();
      await store
        .dispatch(
          productsApi.endpoints.removeProductImage.initiate({
            imageRevision: 7,
            productId: "product-id",
          })
        )
        .unwrap();
      await store
        .dispatch(
          productsApi.endpoints.deleteProduct.initiate({
            productId: "product-id",
          })
        )
        .unwrap();

      assert.deepEqual(calls.find((c) => c.url?.endsWith("/image"))?.params, {
        imageRevision: 7,
      });
      assert.deepEqual(
        calls.map(({ method, url }) => [method, url]),
        [
          ["post", "/admin/products"],
          ["get", "/admin/products/product-id"],
          ["patch", "/admin/products/product-id"],
          ["patch", "/admin/products/product-id/availability"],
          ["delete", "/admin/products/product-id/image"],
          ["delete", "/admin/products/product-id"],
        ]
      );
    } finally {
      store.dispatch(restaurantAuthApi.util.resetApiState());
    }
  });
});
