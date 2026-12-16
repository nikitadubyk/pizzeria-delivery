import assert from "node:assert/strict";
import test from "node:test";
import { costsCsv, invoiceCsv } from "@/lib/verification-csv";
import { costQuerySchema, invoiceSchema } from "./cost.validation";
import { GET as report } from "./monthly/route";
import { GET as download } from "./export/route";
import { GET as invoices, POST as issue } from "./invoices/route";

test("reports, exports and invoices require super admin authentication", async () => {
  for (const handler of [report, download, invoices, issue]) {
    const response = await handler(
      new Request("http://localhost/api/super-admin/verification-report")
    );
    assert.equal(response.status, 401);
  }
});
test("monthly filters accept all restaurants, enforce calendar months and cap pagination", async () => {
  assert.deepEqual(await costQuerySchema.validate({}), { page: 1, limit: 10 });
  for (const value of [
    { month: "2026-13" },
    { month: "2026-00" },
    { month: "26-01" },
    { limit: 101 },
    { page: 0 },
    { page: 10002 },
  ]) {
    assert.equal(await costQuerySchema.isValid(value), false);
  }
  const input = {
    restaurantId: "a",
    month: "2026-01",
    expectedKopecks: 10,
    expectedBilledKopecks: 0,
  };
  assert.equal(await invoiceSchema.isValid(input), true);
  for (const override of [
    { restaurantId: " " },
    { month: undefined },
    { expectedKopecks: 0 },
    { expectedKopecks: 1.5 },
    { expectedBilledKopecks: -1 },
  ]) {
    assert.equal(await invoiceSchema.isValid({ ...input, ...override }), false);
  }
});
test("CSV escapes restaurant names, protects spreadsheet cells and preserves kopecks", () => {
  const row = {
    restaurantId: "one",
    month: "2026-01",
    restaurantName: ' =1;"Пицца"',
    slug: "pizza",
    sms: 1,
    flashCalls: 2,
    unresolved: 1,
    costKopecks: 103,
    billableKopecks: 205,
    unbilledKopecks: 100,
  };
  const csv = costsCsv([row], row);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes(`"' =1;""Пицца"""`));
  assert.ok(
    csv.includes('"Итого";"";"";"";"1";"2";"1";"1,03";"2,05";"1,05";"1,00"')
  );
  const bill = invoiceCsv({
    ...row,
    id: 123,
    amountKopecks: 105,
    issuedAt: "2026-02-01T00:00:00Z",
  });
  assert.ok(bill.includes('"1,05"'));
  assert.ok(!bill.includes('"1,03"'));
});

test("CSV keeps zero totals aligned and quotes multiline restaurant names", () => {
  const empty = costsCsv([], {
    sms: 0,
    flashCalls: 0,
    unresolved: 0,
    costKopecks: 0,
    billableKopecks: 0,
    unbilledKopecks: 0,
  });
  const [header, total, end] = empty.split("\r\n");
  assert.equal(header.split(";").length, 11);
  assert.equal(
    total,
    '"Итого";"";"";"";"0";"0";"0";"0,00";"0,00";"0,00";"0,00"'
  );
  assert.equal(end, "");

  const invoice = invoiceCsv({
    id: 1,
    issuedAt: "2026-01-01T00:00:00Z",
    restaurantId: "pizza",
    restaurantName: '+Пицца; "Рим"\nЦентр',
    month: "2025-12",
    amountKopecks: 1,
  });
  assert.ok(invoice.includes(`"'+Пицца; ""Рим""\nЦентр"`));
  assert.ok(invoice.endsWith('"0,01"\r\n'));
});
