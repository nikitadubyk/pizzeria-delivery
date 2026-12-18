import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import {
  scheduleCustomerSessionCleanup,
  scheduleGuestCartCleanup,
} from "./index";

const monday = new Date("2026-01-05T03:00:00Z");
const previousMonday = new Date("2025-12-29T03:00:00Z");

function startCleanup(t: TestContext, failAt?: Date) {
  t.mock.timers.enable({
    apis: ["Date", "setTimeout"],
    now: monday.getTime() - 1000,
  });
  const runs: Date[] = [];
  const task = scheduleCustomerSessionCleanup(async ({ date: cutoff }) => {
    runs.push(cutoff);
    if (cutoff.getTime() === failAt?.getTime()) {
      failAt = undefined;
      throw new Error("offline");
    }
    return 0;
  });
  t.after(() => task.destroy());
  return { runs, task };
}

test("startup catches up to Monday at 03:00 UTC and keeps a weekly schedule", async (t) => {
  const { runs, task } = startCleanup(t);
  assert.deepEqual(runs, [previousMonday]);
  t.mock.timers.tick(1000);
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.deepEqual(runs, [previousMonday, monday]);
  assert.equal(task.getNextRun()?.toISOString(), "2026-01-12T03:00:00.000Z");
});

test("guest carts run independently when session cleanup fails", async (t) => {
  t.mock.method(console, "error", () => {});
  const { runs } = startCleanup(t, monday);
  const cartRuns: Date[] = [];
  const carts = scheduleGuestCartCleanup(async ({ date }) => {
    cartRuns.push(date);
    return 0;
  });
  t.after(() => carts.destroy());
  t.mock.timers.tick(1000);
  await new Promise<void>((resolve) => setImmediate(resolve));
  t.mock.timers.tick(3_600_000);
  assert.deepEqual(cartRuns, [previousMonday, monday]);
  assert.deepEqual(runs, [previousMonday, monday, monday]);
});

test("a failed scheduled cleanup retries the same cutoff in an hour", async (t) => {
  t.mock.method(console, "error", () => {});
  const { runs } = startCleanup(t, monday);
  t.mock.timers.tick(1000);
  await new Promise<void>((resolve) => setImmediate(resolve));
  t.mock.timers.tick(3_599_999);
  assert.equal(runs.length, 2);
  t.mock.timers.tick(1);
  assert.deepEqual(runs, [previousMonday, monday, monday]);
});

test("an imminent scheduled run replaces a failed startup retry", async (t) => {
  t.mock.method(console, "error", () => {});
  const { runs } = startCleanup(t, previousMonday);
  await Promise.resolve();
  t.mock.timers.tick(1000);
  await new Promise<void>((resolve) => setImmediate(resolve));
  t.mock.timers.tick(3_600_000);
  assert.deepEqual(runs, [previousMonday, monday]);
});
