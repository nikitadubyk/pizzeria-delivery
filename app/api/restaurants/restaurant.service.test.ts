import type { SuperAdminDb } from "@/lib/prisma";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Restaurant } from "@/app/generated/prisma/client";
import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import dayjs from "dayjs";

import {
  RestaurantService,
  type RestaurantRepository,
} from "./restaurant.service";
import type { ManagedImageStorage } from "@/lib/images/types";

const createRestaurant = (overrides: Partial<Restaurant> = {}): Restaurant => ({
  id: "restaurant-id",
  name: "Pizza Place",
  slug: "pizza-place",
  status: "ACTIVE",
  deliveryPrice: 0,
  primaryColor: null,
  createdAt: dayjs("2026-01-01T00:00:00Z").toDate(),
  updatedAt: dayjs("2026-01-01T00:00:00Z").toDate(),
  ...overrides,
});

const createRepository = (
  overrides: Partial<RestaurantRepository> = {}
): RestaurantRepository => ({
  findPage: async () => ({ items: [], total: 0 }),
  findById: async () => null,
  create: async (_superAdminId, data) => createRestaurant(data),
  update: async (_superAdminId, _restaurantId, data) => createRestaurant(data),
  delete: async () => ({
    restaurant: createRestaurant(),
    imageKeys: [],
  }),
  ...overrides,
});

const adminDb = {} as SuperAdminDb;

describe("RestaurantService", () => {
  it("returns a restaurant page through the super-admin repository", async () => {
    const restaurants = [createRestaurant()];
    const service = new RestaurantService(
      createRepository({
        findPage: async (db, pagination) => {
          assert.equal(db, adminDb);
          assert.deepEqual(pagination, { page: 2, limit: 10 });
          return { items: restaurants, total: 11 };
        },
      })
    );

    assert.deepEqual(await service.getPage(adminDb, { page: 2, limit: 10 }), {
      items: restaurants,
      total: 11,
    });
  });

  it("creates a restaurant with validated input", async () => {
    const service = new RestaurantService(
      createRepository({
        create: async (db, data) => {
          assert.equal(db, adminDb);
          assert.deepEqual(data, {
            name: "Pizza Place",
            slug: "pizza-place",
          });
          return createRestaurant(data);
        },
      })
    );

    const restaurant = await service.create(adminDb, {
      name: "Pizza Place",
      slug: "pizza-place",
    });

    assert.equal(restaurant.slug, "pizza-place");
  });

  it("returns not found when a restaurant does not exist", async () => {
    const service = new RestaurantService(createRepository());

    await assert.rejects(
      service.getById(adminDb, "missing-id"),
      (error: unknown) =>
        error instanceof ApiError && error.status === HttpStatus.NOT_FOUND
    );
  });

  it("updates only provided restaurant fields", async () => {
    const service = new RestaurantService(
      createRepository({
        update: async (db, restaurantId, data) => {
          assert.equal(db, adminDb);
          assert.equal(restaurantId, "restaurant-id");
          assert.deepEqual(data, { status: "SUSPENDED" });
          return createRestaurant(data);
        },
      })
    );

    const restaurant = await service.update(adminDb, "restaurant-id", {
      status: "SUSPENDED",
    });

    assert.equal(restaurant.status, "SUSPENDED");
  });

  it("deletes a restaurant by id", async () => {
    const deletedImageKeys: string[][] = [];
    const service = new RestaurantService(
      createRepository({
        delete: async (db, restaurantId) => {
          assert.equal(db, adminDb);
          assert.equal(restaurantId, "restaurant-id");
          return {
            restaurant: createRestaurant(),
            imageKeys: ["image-one", "image-two"],
          };
        },
      }),
      {
        deleteMany: async (keys) => {
          deletedImageKeys.push([...keys]);
        },
      } satisfies Pick<ManagedImageStorage, "deleteMany">
    );

    assert.equal(
      (await service.delete(adminDb, "restaurant-id")).id,
      "restaurant-id"
    );
    assert.deepEqual(deletedImageKeys, [["image-one", "image-two"]]);
  });

  it("returns the completed deletion when image storage keeps failing", async (t) => {
    const log = t.mock.method(console, "error", () => undefined);
    const restaurant = createRestaurant();
    const attempts: string[][] = [];
    const service = new RestaurantService(
      createRepository({
        delete: async () => ({ restaurant, imageKeys: ["addon-photo"] }),
      }),
      {
        deleteMany: async (keys) => {
          attempts.push([...keys]);
          throw new Error("Storage unavailable");
        },
      }
    );

    assert.equal(await service.delete(adminDb, restaurant.id), restaurant);
    assert.deepEqual(attempts, [["addon-photo"], ["addon-photo"]]);
    assert.equal(log.mock.callCount(), 1);
  });
});
