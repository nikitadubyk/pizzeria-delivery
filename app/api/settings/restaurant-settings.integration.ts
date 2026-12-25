// node --env-file=.env --import tsx --test app/api/settings/restaurant-settings.integration.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { it } from "node:test";
import { systemDb } from "@/lib/prisma";
import { validateRequestData } from "../common/validate-request";
import {
  createWorkingWeek,
  createRestaurantSettings,
} from "./restaurant-settings.fixtures";
import { restaurantSettingsService as settings } from "./restaurant-settings.service";
import { updateRestaurantSettingsRequestSchema } from "./restaurant-settings.validation";

it("persists working hours and delivery settings only for the authenticated restaurant", async () => {
  const url = new URL(process.env.DATABASE_URL!);
  assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
  assert.equal(url.pathname, "/pizzeria_delivery");

  const restaurants = await systemDb.restaurant.createManyAndReturn({
    data: ["a", "b"].map((name) => ({
      name,
      slug: `schedule-${name}-${randomUUID()}`,
    })),
    select: { id: true },
  });
  const [first, second] = restaurants;
  try {
    const defaults = createRestaurantSettings();
    assert.deepEqual(await settings.get(first.id), defaults);

    const order = {
      city: "Екатеринбург",
      address: "ул. Ленина, д. 5",
      coordinates: [60.59, 56.84],
      phone: "+79991234567",
      addressComment: "Вход со двора",
      deliveryEnabled: false,
      pickupEnabled: true,
      paymentMethods: ["card"],
    };
    const week = createWorkingWeek();
    week[5] = { open: "09:00", close: "02:00", closed: false };
    const patch = await validateRequestData(
      {
        restaurantId: second.id,
        ...order,
        workingHours: week,
        intervalMinutes: 60,
        leadMinutes: 0,
      },
      updateRestaurantSettingsRequestSchema
    );
    const updated = await settings.update(first.id, patch);
    assert.deepEqual(updated, {
      ...defaults,
      ...order,
      workingHours: week,
      intervalMinutes: 60,
      leadMinutes: 0,
    });
    await settings.update(first.id, { deliveryPrice: 100 });
    assert.deepEqual(await settings.get(first.id), {
      ...updated,
      deliveryPrice: 100,
    });
    const reset = {
      coordinates: null,
      pickupEnabled: false,
    };
    assert.deepEqual(await settings.update(first.id, reset), {
      ...updated,
      deliveryPrice: 100,
      ...reset,
    });
    assert.deepEqual(await settings.get(second.id), defaults);

    const schedule = await settings.getDeliverySchedule(first.id);
    assert.equal(schedule.timeZone, "Europe/Moscow");
    assert.equal(schedule.intervalMinutes, 60);
    assert.equal(schedule.leadMinutes, 0);
    assert.deepEqual(schedule.hours[5], [{ open: "09:00", close: "02:00" }]);
    assert.deepEqual(schedule.hours[6], []);
    assert.deepEqual(
      (await settings.getDeliverySchedule(second.id)).hours[5],
      []
    );
  } finally {
    await systemDb.restaurant.deleteMany({
      where: { id: { in: restaurants.map(({ id }) => id) } },
    });
  }
});
