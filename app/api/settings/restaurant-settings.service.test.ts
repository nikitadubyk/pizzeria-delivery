import assert from "node:assert/strict";
import { describe, it } from "node:test";
import dayjs from "dayjs";
import { getDeliveryDays } from "@/lib/delivery-time";

import { ApiError, HttpStatus } from "@/app/api/common/api-response";

import { createWorkingWeek } from "./restaurant-settings.fixtures";
import {
  RestaurantSettingsService,
  type RestaurantSettingsRepository,
} from "./restaurant-settings.service";

const defaults = {
  deliveryPrice: 0,
  primaryColor: null,
  workingHours: null,
  intervalMinutes: 15,
  leadMinutes: 30,
};

const createRepository = (
  overrides: Partial<RestaurantSettingsRepository> = {}
): RestaurantSettingsRepository => ({
  find: async () => defaults,
  findSchedule: async () => defaults,
  update: async (_restaurantId, data) => ({
    ...defaults,
    ...data,
  }),
  ...overrides,
});

describe("RestaurantSettingsService", () => {
  it("loads settings for the authenticated restaurant", async () => {
    const service = new RestaurantSettingsService(
      createRepository({
        find: async (restaurantId) => {
          assert.equal(restaurantId, "restaurant-id");
          return { ...defaults, deliveryPrice: 30_000 };
        },
      })
    );

    assert.deepEqual(await service.get("restaurant-id"), {
      ...defaults,
      workingHours: createWorkingWeek(),
      deliveryPrice: 30_000,
    });
  });

  it("updates settings only for the authenticated restaurant", async () => {
    const service = new RestaurantSettingsService(
      createRepository({
        update: async (restaurantId, data) => {
          assert.equal(restaurantId, "restaurant-id");
          assert.deepEqual(data, { deliveryPrice: 45_000 });
          return { ...defaults, ...data };
        },
      })
    );

    assert.deepEqual(
      await service.update("restaurant-id", { deliveryPrice: 45_000 }),
      { ...defaults, workingHours: createWorkingWeek(), deliveryPrice: 45_000 }
    );
  });

  it("offers eight Moscow dates and carries a Sunday shift into a closed Monday", async () => {
    const week = createWorkingWeek();
    week[0] = { open: "22:00", close: "02:00", closed: false };
    week[2] = { open: "09:00", close: "23:00", closed: false };
    const service = new RestaurantSettingsService(
      createRepository({
        findSchedule: async (id) => {
          assert.equal(id, "restaurant-id");
          return { workingHours: week, intervalMinutes: 30, leadMinutes: 45 };
        },
      })
    );
    const schedule = await service.getDeliverySchedule("restaurant-id");
    const days = getDeliveryDays(schedule, dayjs("2026-12-20T21:05:00Z"));
    assert.equal(days.length, 8);
    assert.equal(days[0].date, "2026-12-21");
    assert.deepEqual(
      days[0].slots.map(({ start }) => start.format("HH:mm")),
      ["01:00", "01:30"]
    );
    assert.equal(days[1].slots[0].start.format("HH:mm"), "09:00");
    assert.equal(days[7].slots.length, 4);
  });

  it("keeps previously saved overlapping shifts readable for correction", async () => {
    const workingHours = createWorkingWeek();
    workingHours[0] = { open: "22:00", close: "02:00", closed: false };
    workingHours[1] = { open: "01:10", close: "04:10", closed: false };
    const service = new RestaurantSettingsService(
      createRepository({ find: async () => ({ ...defaults, workingHours }) })
    );

    assert.deepEqual(
      (await service.get("restaurant-id")).workingHours,
      workingHours
    );
  });

  it("returns not found when the scoped restaurant is missing", async () => {
    const service = new RestaurantSettingsService(
      createRepository({ find: async () => null })
    );

    await assert.rejects(
      service.get("restaurant-id"),
      (error: unknown) =>
        error instanceof ApiError && error.status === HttpStatus.NOT_FOUND
    );
  });
});
