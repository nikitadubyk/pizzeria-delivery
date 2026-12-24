import assert from "node:assert/strict";
import { it } from "node:test";
import dayjs from "dayjs";

import { deliveryTimeSchema } from "../validation/delivery-time";
import {
  getDeliveryDays,
  getNextOpeningTime,
  isDeliveryTimeAvailable,
  isRestaurantOpen,
  type DeliverySchedule,
} from ".";

const schedule: DeliverySchedule = {
  timeZone: "Europe/Moscow",
  hours: {
    5: [
      { open: "09:00", close: "12:05" },
      { open: "14:00", close: "14:30" },
    ],
    6: [{ open: "10:00", close: "11:00" }],
  },
};
const now = dayjs("2026-12-18T07:56:00Z");
const starts = (config: DeliverySchedule, time = now) =>
  getDeliveryDays(config, time)[0].slots.map(({ start }) =>
    start.format("HH:mm")
  );

it("keeps unavailable time zones out of the picker and validation", () => {
  for (const timeZone of ["", "Invalid/Zone"]) {
    const invalid = { ...schedule, timeZone };
    assert.deepEqual(getDeliveryDays(invalid, now), []);
    assert.equal(isRestaurantOpen(invalid, now), false);
    assert.equal(getNextOpeningTime(invalid, now), null);
    assert.equal(
      isDeliveryTimeAvailable(invalid, "2030-01-01T10:00:00.000Z"),
      false
    );
  }
});

it("checks actual Moscow working hours independently of available delivery slots", () => {
  const short = {
    ...schedule,
    intervalMinutes: 60,
    leadMinutes: 30,
    hours: { 5: [{ open: "09:00", close: "09:15" }] },
  };
  const opening = dayjs("2026-12-18T06:00:00Z");
  const closing = opening.add(15, "minute");
  assert.equal(isRestaurantOpen(short, opening.subtract(1, "second")), false);
  assert.equal(isRestaurantOpen(short, opening), true);
  assert.equal(isRestaurantOpen(short, closing.subtract(1, "second")), true);
  assert.equal(isRestaurantOpen(short, closing), false);
  assert.equal(
    getNextOpeningTime(short, closing)?.format("YYYY-MM-DD HH:mm"),
    "2026-12-25 09:00"
  );
});

it("keeps a Sunday night shift open on a closed Monday until its end", () => {
  const night = {
    ...schedule,
    hours: { 0: [{ open: "22:00", close: "02:00" }] },
  };
  const midnight = dayjs("2026-12-20T21:00:00Z");
  assert.equal(isRestaurantOpen(night, midnight), true);
  const closing = midnight.add(2, "hour");
  assert.equal(isRestaurantOpen(night, closing), false);
  assert.equal(
    getNextOpeningTime(night, closing)?.format("YYYY-MM-DD HH:mm"),
    "2026-12-27 22:00"
  );
});

it("skips a shift that continues a night shift without a break", () => {
  const night: DeliverySchedule = {
    ...schedule,
    hours: {
      0: [{ open: "22:00", close: "02:00" }],
      1: [{ open: "02:00", close: "04:10" }],
    },
  };
  const monday = dayjs("2026-12-20T21:40:00Z");
  assert.equal(isRestaurantOpen(night, monday), true);
  assert.equal(
    getNextOpeningTime(night, monday)?.format("YYYY-MM-DD HH:mm"),
    "2026-12-27 22:00"
  );
});

it("finds the first real gap in unordered, overlapping and adjacent shifts", () => {
  const hours = {
    5: [
      { open: "12:01", close: "13:00" },
      { open: "11:00", close: "12:00" },
      { open: "09:00", close: "11:00" },
      { open: "10:00", close: "10:30" },
    ],
  };
  assert.equal(
    getNextOpeningTime({ ...schedule, hours }, now)?.format("HH:mm"),
    "12:01"
  );
});

it("returns no next opening when the restaurant never closes", () => {
  const hours = Object.fromEntries(
    Array.from({ length: 7 }, (_, day) => [
      day,
      [{ open: "00:00", close: "24:00" }],
    ])
  );
  assert.equal(getNextOpeningTime({ ...schedule, hours }, now), null);
});

it("finds the first future opening and ignores empty or invalid shifts", () => {
  const before = dayjs("2026-12-18T05:59:00Z");
  assert.equal(getNextOpeningTime(schedule, before)?.format("HH:mm"), "09:00");
  const after = dayjs("2026-12-18T09:05:00Z");
  assert.equal(isRestaurantOpen(schedule, after), false);
  assert.equal(getNextOpeningTime(schedule, after)?.format("HH:mm"), "14:00");
  const closed = {
    ...schedule,
    hours: { 5: [{ open: "09:00", close: "09:00" }] },
  };
  assert.equal(isRestaurantOpen(closed, now), false);
  assert.equal(getNextOpeningTime(closed, now), null);
  assert.equal(getNextOpeningTime({ ...schedule, hours: {} }, now), null);
});

it("uses restaurant time, preparation time and only complete windows outside breaks", () => {
  const days = getDeliveryDays({ ...schedule, leadMinutes: 30 }, now);
  assert.equal(days.length, 8);
  assert.deepEqual(
    days[0].slots.map(({ start }) => start.format("HH:mm")),
    ["11:30", "11:45", "14:00", "14:15"]
  );
  assert.equal(days[0].slots[0].end.format("HH:mm"), "11:45");
  assert.equal(days[1].slots.length, 4);
  assert.deepEqual(days[2].slots, []);
  assert.equal(days[7].slots[0].start.format("HH:mm"), "09:00");
});

it("removes started slots at the minute boundary and keeps future dates after closing", () => {
  assert.deepEqual(starts(schedule, dayjs("2026-12-18T11:00:00Z")), ["14:15"]);
  const days = getDeliveryDays(schedule, dayjs("2026-12-18T12:00:00Z"));
  assert.deepEqual(days[0].slots, []);
  assert.equal(days[1].slots[0].start.format("HH:mm"), "10:00");
});

it("supports hourly delivery with an opening time off the hour and ignores invalid shifts", () => {
  const hourly = {
    ...schedule,
    intervalMinutes: 60,
    hours: {
      5: [
        { open: "15:20", close: "17:30" },
        { open: "09:60", close: "21:00" },
        { open: "19:00", close: "19:00" },
      ],
    },
  };
  assert.deepEqual(starts(hourly), ["15:20", "16:20"]);
  assert.deepEqual(
    getDeliveryDays({ ...schedule, intervalMinutes: 0 }, now),
    []
  );
});

it("carries a night shift into a new local day without duplicating windows", () => {
  const night = {
    ...schedule,
    hours: {
      4: [{ open: "23:00", close: "01:00" }],
      5: [{ open: "00:30", close: "01:15" }],
    },
  };
  const midnight = dayjs("2026-12-17T21:05:00Z");
  assert.deepEqual(starts(night, midnight), [
    "00:15",
    "00:30",
    "00:45",
    "01:00",
  ]);
  assert.equal(getDeliveryDays(night, midnight)[0].date, "2026-12-18");
});

it("keeps the final interval ending at midnight and skips closed days", () => {
  const days = getDeliveryDays(
    {
      ...schedule,
      hours: { 5: [{ open: "23:45", close: "24:00" }] },
    },
    now
  );
  assert.equal(days[0].slots.length, 1);
  assert.equal(
    days[0].slots[0].end.format("YYYY-MM-DD HH:mm"),
    "2026-12-19 00:00"
  );
  assert.deepEqual(days[1].slots, []);
});

it("rechecks the selection against the current schedule on submission", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: now.valueOf() });
  const schema = deliveryTimeSchema(schedule);
  assert.equal(schema.isValidSync(""), false);
  assert.equal(schema.isValidSync("2026-12-18T09:30:00.000Z"), false);
  assert.equal(schema.isValidSync("2026-12-18T08:02:00.000Z"), false);
  const selected = "2026-12-18T08:00:00.000Z";
  assert.equal(schema.isValidSync(selected), true);
  t.mock.timers.tick(4 * 60_000);
  assert.equal(schema.isValidSync(selected), false);
});

it("validates night shifts and rejects the same weekday outside the booking period", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: now.valueOf() });
  const schema = deliveryTimeSchema({
    ...schedule,
    hours: { 5: [{ open: "23:00", close: "01:00" }] },
  });
  assert.equal(schema.isValidSync("2026-12-18T21:15:00.000Z"), true);
  assert.equal(schema.isValidSync("2026-12-18T22:00:00.000Z"), false);
  assert.equal(schema.isValidSync("2026-12-25T20:45:00.000Z"), true);
  assert.equal(schema.isValidSync("2026-12-25T21:15:00.000Z"), false);
});
