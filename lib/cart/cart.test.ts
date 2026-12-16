import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { it } from "node:test";
import { MAX_CART_LINES, MAX_QUANTITY } from "@/api-contracts/cart";
import {
  addSchema,
  editSchema,
  removeSchema,
  selectionSchema,
  refreshSchema,
} from "@/app/api/cart/cart.validation";
import { validateRequestData } from "@/app/api/common/validate-request";
import { addCartItem, updateCartItem, removeCartItems } from ".";

const item = {
  productId: "pizza",
  variantId: "small",
  quantity: 1,
  addonIds: ["a", "b"],
};
const first = { ...item, id: randomUUID() };
const second = { ...first, id: randomUUID(), variantId: "large", quantity: 3 };
const id = first.id;

it("merges repeated selections regardless of addon order without mutating input", () => {
  const { items, changedId } = addCartItem([first], {
    ...item,
    addonIds: ["b", "a"],
  });
  assert.deepEqual(items, [{ ...first, quantity: 2 }]);
  assert.equal(changedId, id);
  assert.equal(first.quantity, 1);
});
it("keeps distinct products, variants and addon combinations separate", () => {
  for (const change of [
    { productId: "b" },
    { variantId: "medium" },
    { addonIds: [] },
    { addonIds: ["a"] },
  ]) {
    const { items, changedId } = addCartItem([first], { ...item, ...change });
    assert.equal(items.length, 2);
    assert.notEqual(changedId, id);
    assert.deepEqual(items[1], { ...item, ...change, id: changedId });
  }
});
it("PATCH preserves omitted fields, clears addons and merges identical lines", async () => {
  const items = [first, second];
  for (const patch of [
    { quantity: 3 },
    { addonIds: [] },
    { variantId: "medium" },
  ]) {
    const body = await validateRequestData({ items, id, ...patch }, editSchema);
    assert.deepEqual(body, { items, id, ...patch });
    assert.deepEqual(updateCartItem(items, { id, ...patch }).items, [
      { ...first, ...patch },
      second,
    ]);
  }
  const merged = updateCartItem(items, { id, variantId: "large" });
  assert.deepEqual(merged, {
    items: [{ ...second, quantity: 4 }],
    changedId: second.id,
  });
});
it("rejects overflow on add or edit even when each quantity is valid", () => {
  const max = { ...first, quantity: MAX_QUANTITY };
  assert.throws(() => addCartItem([max], item), {
    status: 400,
  });
  assert.throws(
    () => updateCartItem([max, second], { id, variantId: "large" }),
    { status: 400 }
  );
});
it("enforces the distinct line limit without blocking an existing selection", () => {
  const full = Array.from({ length: MAX_CART_LINES }, (_, i) => ({
    ...first,
    id: randomUUID(),
    variantId: String(i),
  }));
  assert.throws(() => addCartItem(full, item), {
    status: 400,
  });
  assert.equal(
    addCartItem(full, { ...item, variantId: "0" }).items[0].quantity,
    2
  );
});
it("deletes one or all, rejects missing ids and retains stale lines until repricing", () => {
  const items = [first, second];
  assert.deepEqual(removeCartItems(items, { target: "all" }).items, []);
  assert.deepEqual(removeCartItems(items, { target: "line", id }).items, [
    second,
  ]);
  assert.deepEqual(
    removeCartItems(items, { target: "unavailable" }).items,
    items
  );
  assert.throws(() => removeCartItems([], { target: "line", id }), {
    status: 404,
  });
  assert.throws(() => updateCartItem([], { id, quantity: 1 }), { status: 404 });
});
it("rejects forged financial fields, foreign scope and invalid selections", async () => {
  for (const patch of [
    { productId: " " },
    { variantId: "" },
    { addonIds: null },
    { addonIds: undefined },
    { addonIds: ["a", "a"] },
    { addonIds: [null] },
    { addonIds: [""] },
    { productId: "a".repeat(129) },
    { unitPrice: 0 },
    { discountPercent: 100 },
    { restaurantId: "a" },
    { method: "POST" },
    { total: 0 },
    ...[null, 0, -1, 100, 1.1, "2", true, Number.MAX_SAFE_INTEGER].map(
      (quantity) => ({ quantity })
    ),
  ]) {
    await assert.rejects(
      validateRequestData({ ...item, ...patch }, selectionSchema),
      { status: 400 }
    );
    await assert.rejects(
      validateRequestData({ ...item, items: [], ...patch }, addSchema),
      { status: 400 }
    );
  }
  assert.deepEqual(
    await validateRequestData({ ...item, items: [] }, addSchema),
    { ...item, items: [] }
  );
});
it("requires a specific change and a compatible delete target", async () => {
  const items = [first];
  for (const patch of [
    {},
    { quantity: 0 },
    { quantity: null },
    { quantity: "1" },
    { variantId: null },
    { productId: "other" },
    { quantity: 1, price: 0 },
    { addonIds: ["a", "a"] },
    { id: "invalid", quantity: 1 },
  ]) {
    await assert.rejects(
      validateRequestData({ items, id, ...patch }, editSchema),
      { status: 400 }
    );
  }
  for (const payload of [
    {},
    { id },
    { target: "line" },
    { target: "line", id: "invalid" },
    { target: "all", id },
    { target: "unknown" },
    { target: "all", restaurantId: "a" },
  ]) {
    await assert.rejects(
      validateRequestData({ items, ...payload }, removeSchema),
      { status: 400 }
    );
  }
});
it("rejects untrusted prices, duplicate ids, duplicate selections and invalid cart data", async () => {
  for (const items of [
    undefined,
    null,
    {},
    [null],
    [{ ...first, unitPrice: 123 }],
    [{ ...first, quantity: 100 }],
    [first, { ...second, id }],
    [first, { ...first, id: randomUUID(), addonIds: ["b", "a"] }],
    [{ ...first, addonIds: [{}] }],
    Array.from({ length: MAX_CART_LINES + 1 }, (_, i) => ({
      ...first,
      id: randomUUID(),
      variantId: String(i),
    })),
  ]) {
    await assert.rejects(validateRequestData({ items }, refreshSchema), {
      status: 400,
    });
  }
  assert.deepEqual(
    await validateRequestData({ items: [first, second] }, refreshSchema),
    { items: [first, second] }
  );
});
