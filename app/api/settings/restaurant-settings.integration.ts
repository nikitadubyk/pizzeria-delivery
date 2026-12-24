// node --env-file=.env --import tsx --test app/api/settings/restaurant-settings.integration.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { it } from "node:test";
import { systemDb } from "@/lib/prisma";
import { validateRequestData } from "../common/validate-request";
import { createWorkingWeek } from "./restaurant-settings.fixtures";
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
    const defaults = await settings.get(first.id);
    assert.equal(defaults.intervalMinutes, 15);
    assert.equal(defaults.leadMinutes, 30);
    assert.deepEqual(defaults.workingHours, createWorkingWeek());

    const week = createWorkingWeek();
    week[5] = { open: "09:00", close: "02:00", closed: false };
    const patch = await validateRequestData(
      {
        restaurantId: second.id,
        workingHours: week,
        intervalMinutes: 60,
        leadMinutes: 0,
      },
      updateRestaurantSettingsRequestSchema
    );
    const updated = await settings.update(first.id, patch);
    assert.deepEqual(updated, {
      ...defaults,
      workingHours: week,
      intervalMinutes: 60,
      leadMinutes: 0,
    });
    await settings.update(first.id, { deliveryPrice: 100 });
    assert.deepEqual(await settings.get(first.id), {
      ...updated,
      deliveryPrice: 100,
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
