import assert from "node:assert/strict";
import { it } from "node:test";
import {
  calculateProductLine,
  calculateCartTotal,
  calculateOrderTotal,
  calculateLineTotal,
} from "./index";
import { quoteOrder } from "./quote-order";

it("rounds discounts per variant before additions, quantities and delivery", () => {
  const line = calculateProductLine(101, 50, [{ price: 20 }], 2);
  assert.deepEqual(line, { unitPrice: 71, lineTotal: 142, discount: 100 });
  assert.deepEqual(calculateProductLine(101, 100, [{ price: 20 }], 2), {
    unitPrice: 20,
    lineTotal: 40,
    discount: 202,
  });
  const lines = [
    { ...line, quantity: 2 },
    { unitPrice: 5, quantity: 1 },
  ];
  assert.deepEqual(calculateOrderTotal(lines, 30), {
    subtotal: 147,
    deliveryPrice: 30,
    total: 177,
  });
});
it("discounts only the variant and checks the line discount for overflow", () => {
  const addons = [{ price: 57 }, { price: 12 }];
  assert.deepEqual(calculateProductLine(101, null, addons, 3), {
    unitPrice: 170,
    lineTotal: 510,
    discount: 0,
  });
  assert.deepEqual(calculateProductLine(101, 50, addons, 3), {
    unitPrice: 120,
    lineTotal: 360,
    discount: 150,
  });
  assert.throws(
    () => calculateProductLine(2, 100, [], Number.MAX_SAFE_INTEGER),
    RangeError
  );
  assert.throws(
    () => calculateProductLine(100, 0, [{ price: -1 }], 1),
    RangeError
  );
});
it("rejects fractional, negative and unsafe amounts", () => {
  for (const quantity of [0, -1, 1.5, Number.MAX_SAFE_INTEGER])
    assert.throws(
      () => calculateCartTotal([{ unitPrice: 10, quantity }]),
      RangeError
    );
  assert.throws(() => calculateOrderTotal([], -1), RangeError);
  assert.throws(() => calculateProductLine(100, 101, [], 1), RangeError);
  assert.throws(() => calculateProductLine(0.01, 10, [], 1), RangeError);
});
it("rejects empty carts and duplicate add-ons before reading the catalog", async () => {
  await assert.rejects(quoteOrder("r", []), { status: 400 });
  await assert.rejects(
    quoteOrder("r", [
      { productId: "p", variantId: "v", quantity: 1, addonIds: ["a", "a"] },
    ]),
    { status: 400 }
  );
});
it("protects line totals, including a free selection and unsafe quantities", () => {
  assert.equal(calculateLineTotal({ unitPrice: 0, quantity: 99 }), 0);
  assert.equal(calculateLineTotal({ unitPrice: 101, quantity: 2 }), 202);
  assert.throws(
    () =>
      calculateLineTotal({ unitPrice: Number.MAX_SAFE_INTEGER, quantity: 2 }),
    RangeError
  );
  assert.throws(
    () => calculateLineTotal({ unitPrice: -1, quantity: 2 }),
    RangeError
  );
});
