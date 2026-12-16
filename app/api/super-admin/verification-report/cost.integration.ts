import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { systemDb as db, getRestaurantDb } from "@/lib/prisma";
import { createInvoice, readCosts, readInvoices } from "./cost.repository";
import { ApiError } from "@/app/api/common/api-response";

test("monthly costs and invoice claims stay isolated across tenants, months and concurrent requests", async (t) => {
  const url = new URL(process.env.DATABASE_URL!);
  assert.ok(
    ["localhost", "127.0.0.1"].includes(url.hostname) &&
      url.pathname === "/pizzeria_delivery"
  );
  assert.notEqual(process.env.NODE_ENV, "production");
  const ids = [randomUUID(), randomUUID()];
  const [a, b] = ids;
  const where = { restaurantId: { in: ids } };
  t.after(async () => {
    await db.verificationAttempt.deleteMany({ where });
    await db.verificationInvoice.deleteMany({ where });
    await db.restaurant.deleteMany({ where: { id: { in: ids } } });
    await db.$disconnect();
  });
  await db.restaurant.createMany({
    data: ids.map((id) => ({ id, name: "Report test", slug: "cost-" + id })),
  });
  const month = "2098-12";
  const period = { restaurantId: a, month };
  const attempt = (restaurantId: string, createdAt: string) => ({
    id: randomUUID(),
    restaurantId,
    createdAt: new Date(createdAt),
    requestId: randomUUID(),
    provider: "test",
    operationId: randomUUID(),
    ipHash: "-",
    phoneHash: "-",
    status: "ACCEPTED" as const,
    method: "SMS" as const,
    costKopecks: 111,
    billableKopecks: 220,
  });
  const first = month + "-01T00:00:00Z";
  const last = month + "-31T23:59:59.999Z";
  await db.verificationAttempt.createMany({
    data: [
      attempt(a, first),
      attempt(b, last),
      attempt(a, "2099-01-01T00:00:00Z"),
      {
        ...attempt(a, last),
        method: "FLASHCALL",
        status: "UNKNOWN",
        costKopecks: null,
        billableKopecks: 0,
      },
    ],
  });
  const page = await readCosts(db, { month }, { page: 1, limit: 1 });
  assert.equal(page.total, 2);
  assert.equal(page.items.length, 1);
  assert.deepEqual(page.totals, {
    sms: 2,
    flashCalls: 1,
    costKopecks: 222,
    billableKopecks: 440,
    unbilledKopecks: 440,
    unresolved: 1,
  });
  const empty = await readCosts(db, { month }, { page: 3, limit: 1 });
  assert.deepEqual(empty.items, []);
  assert.deepEqual(empty.totals, page.totals);
  assert.equal((await readCosts(db, { month })).items.length, 2);
  assert.equal(
    (await readCosts(db, { restaurantId: a })).items[0].month,
    "2099-01"
  );
  const quote = { ...period, expectedKopecks: 220, expectedBilledKopecks: 0 };
  const conflict = (error: unknown) =>
    error instanceof ApiError && error.status === 409;
  await assert.rejects(
    createInvoice(db, { ...quote, expectedKopecks: 100 }),
    conflict
  );
  const results = await Promise.allSettled([
    createInvoice(db, quote),
    createInvoice(db, quote),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.ok(results.some((r) => r.status === "rejected" && conflict(r.reason)));
  assert.equal((await readCosts(db, period)).totals.unbilledKopecks, 0);
  assert.equal(
    (await readCosts(db, { restaurantId: b, month })).totals.unbilledKopecks,
    220
  );
  assert.equal(
    (await readCosts(db, { restaurantId: a, month: "2099-01" })).totals
      .unbilledKopecks,
    220
  );
  assert.equal(await getRestaurantDb(b).verificationInvoice.count(), 0);
  await db.verificationAttempt.create({ data: attempt(a, last) });
  await assert.rejects(createInvoice(db, quote), conflict);
  await createInvoice(db, { ...quote, expectedBilledKopecks: 220 });
  const bills = await readInvoices(db, period);
  assert.deepEqual(
    bills.map((bill) => Number(bill.amountKopecks)),
    [220, 220]
  );
  assert.equal(
    await db.verificationAttempt.count({
      where: { restaurantId: a, invoiceId: { not: null } },
    }),
    2
  );
});
