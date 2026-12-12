import assert from "node:assert/strict";
import { it } from "node:test";
import {
  calculateProductPrice,
  calculateCartTotal,
  calculateOrderTotal,
} from "./index";
import { quoteOrder } from "./quote-order";

it("rounds discounts per variant before additions, quantities and delivery", () => {
  const unitPrice = calculateProductPrice(101, 50, [{ price: 20 }]);
  assert.equal(unitPrice, 71);
  assert.equal(calculateProductPrice(101, 100, [{ price: 20 }]), 20);
  const lines = [
    { unitPrice, quantity: 2 },
    { unitPrice: 5, quantity: 1 },
  ];
  assert.deepEqual(calculateOrderTotal(lines, 30), {
    subtotal: 147,
    deliveryPrice: 30,
    total: 177,
  });
});
it("rejects fractional, negative and unsafe amounts", () => {
  for (const quantity of [0, -1, 1.5, Number.MAX_SAFE_INTEGER])
    assert.throws(
      () => calculateCartTotal([{ unitPrice: 10, quantity }]),
      RangeError
    );
  assert.throws(() => calculateOrderTotal([], -1), RangeError);
  assert.throws(() => calculateProductPrice(100, 101, []), RangeError);
  assert.throws(() => calculateProductPrice(0.01, 10, []), RangeError);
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
