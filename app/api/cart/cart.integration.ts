// Run against the local Next server with node --env-file=.env --import tsx --test app/api/cart/cart.integration.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { it } from "node:test";
import { cartEntries, EMPTY_CART, type CartDto } from "@/api-contracts/cart";
import { RESTAURANT_SLUG_HEADER } from "@/api-contracts/restaurants";
import { getRestaurantDb, systemDb } from "@/lib/prisma";
import { quoteOrder } from "@/lib/pricing/quote-order";

const origin = "http://127.0.0.1:" + (process.env.CART_TEST_PORT ?? "3000");

async function request(
  slug: string | undefined,
  method: string,
  body?: unknown,
  path = ""
) {
  const response = await fetch(origin + "/api/cart" + path, {
    method,
    body: JSON.stringify(body),
    headers: {
      "Content-Type": "application/json",
      ...(slug !== undefined && { [RESTAURANT_SLUG_HEADER]: slug }),
    },
  });
  assert.equal(response.headers.has("set-cookie"), false);
  return response;
}
async function read(response: Response): Promise<CartDto> {
  const data = await response.json();
  assert.equal(response.status, 200, JSON.stringify(data));
  assert.equal(response.headers.get("cache-control"), "no-store");
  return data;
}

it("prices independent cart requests against the live menu", async (t) => {
  const suffix = randomUUID();
  const slug = "cart-a-" + suffix;
  const other = "cart-b-" + suffix;
  const ids: string[] = [];
  try {
    for (const name of [slug, other]) {
      const restaurant = await systemDb.restaurant.create({
        data: { name, slug: name, deliveryPrice: 30 },
        select: { id: true },
      });
      ids.push(restaurant.id);
    }
    const restaurantId = ids[0];
    const db = getRestaurantDb(restaurantId);
    const category = await db.category.create({
      data: { restaurantId, name: "Пицца", isPublished: true },
    });
    const product = await db.product.create({
      data: {
        restaurantId,
        categoryId: category.id,
        name: "Пепперони",
        slug: "pizza",
        isAvailable: true,
        discountPercent: 50,
      },
    });
    const productId = product.id;
    const variant = await db.productVariant.create({
      data: { restaurantId, productId, price: 101, name: "25 см" },
    });
    const addon = await db.addon.create({
      data: { restaurantId, name: "Сыр", price: 20 },
    });
    await db.productAddon.create({
      data: { restaurantId, productId, addonId: addon.id },
    });
    const item = {
      productId,
      variantId: variant.id,
      addonIds: [addon.id],
      quantity: 2,
    };
    const send = (method: string, body: unknown) => request(slug, method, body);
    const refresh = async (cart: CartDto) =>
      read(
        await request(slug, "POST", { items: cartEntries(cart) }, "/refresh")
      );
    const add = { items: [], ...item };
    await t.test(
      "resolves the restaurant only from X-Restaurant-Slug",
      async () => {
        const query = "?slug=" + slug;
        assert.equal(
          (await request(undefined, "POST", add, query)).status,
          400
        );
        assert.equal(
          (await request(undefined, "POST", { items: [] }, "/refresh" + query))
            .status,
          400
        );
        assert.equal((await request(other, "POST", add, query)).status, 409);
        assert.equal((await request("invalid_slug", "POST", add)).status, 400);
        assert.equal(
          (await request(slug + ", " + other, "POST", add)).status,
          400
        );
        assert.equal((await send("POST", { ...add, slug: other })).status, 400);
      }
    );
    await t.test(
      "validates cart inputs and tenant without issuing cookies",
      async () => {
        assert.equal((await request(slug, "GET")).status, 405);
        assert.equal((await request("", "POST", add)).status, 400);
        assert.equal((await request(other, "POST", add)).status, 409);
        assert.equal(
          (await request("missing-" + suffix, "POST", add)).status,
          404
        );
        for (const invalid of [
          null,
          item,
          { ...add, unitPrice: 1 },
          { ...add, restaurantId: ids[1] },
          { ...add, quantity: 100 },
          { ...add, method: "PATCH" },
        ]) {
          assert.equal((await send("POST", invalid)).status, 400);
        }
        assert.equal((await send("PATCH", null)).status, 400);
        assert.equal((await send("DELETE", null)).status, 400);
        assert.equal(
          (await send("POST", { ...add, variantId: "bad" })).status,
          409
        );
        assert.equal(
          (await send("POST", { ...add, addonIds: ["unknown"] })).status,
          409
        );
        const malformed = await fetch(origin + "/api/cart", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            [RESTAURANT_SLUG_HEADER]: slug,
          },
          body: "{",
        });
        assert.equal(malformed.status, 400);
      }
    );
    const cart = await read(await send("POST", add));
    assert.deepEqual(cart.lines[0].item, item);
    assert.equal(cart.lines[0].lineTotal, 142);
    assert.equal(cart.total, 172);
    assert.equal(cart.count, 2);
    assert.equal(cart.originalSubtotal, 242);
    assert.equal(cart.subtotal, 142);
    assert.equal(cart.discount, 100);
    assert.equal(cart.lines[0].variantLabel, "25 см");
    assert.deepEqual(cart.lines[0].addonNames, ["Сыр"]);
    const id = cart.lines[0].id;
    await t.test(
      "keeps a valid line when an earlier selection is unavailable",
      async () => {
        const missing = { ...item, id: randomUUID(), variantId: "removed" };
        const items = [missing, ...cartEntries(cart)];
        const mixed = await read(
          await request(slug, "POST", { items }, "/refresh")
        );
        assert.deepEqual(mixed, { ...cart, unavailable: [missing] });
        assert.deepEqual(
          await read(
            await send("DELETE", { items, target: "line", id: missing.id })
          ),
          cart
        );
      }
    );
    await t.test(
      "never reuses selections between requests or trusts submitted prices",
      async () => {
        assert.deepEqual(await refresh(EMPTY_CART), EMPTY_CART);
        const again = await read(await send("POST", add));
        assert.equal(again.count, 2);
        assert.notEqual(again.lines[0].id, id);
        assert.deepEqual(await refresh(cart), cart);
        assert.equal(
          (await send("PATCH", { items: [], id, quantity: 1 })).status,
          404
        );
        const forged = { ...cartEntries(cart)[0], unitPrice: 0 };
        assert.equal(
          (await send("POST", { ...add, items: [forged] })).status,
          400
        );
        assert.deepEqual(
          await read(
            await request(
              other,
              "POST",
              { items: cartEntries(cart) },
              "/refresh"
            )
          ),
          { ...EMPTY_CART, unavailable: cartEntries(cart) }
        );
      }
    );
    await t.test(
      "merges edited lines, rejects overflow and clears the cart",
      async () => {
        const plain = await read(
          await send("POST", { ...add, addonIds: [], quantity: 97 })
        );
        const two = await read(
          await send("POST", { ...item, items: cartEntries(plain) })
        );
        const combined = await read(
          await send("PATCH", {
            items: cartEntries(two),
            id: two.lines[1].id,
            addonIds: [],
          })
        );
        assert.equal(combined.lines.length, 1);
        assert.equal(combined.count, 99);
        assert.equal(combined.total, 5079);
        assert.deepEqual(combined.lines[0].item.addonIds, []);
        assert.equal(
          (
            await send("POST", {
              ...item,
              items: cartEntries(combined),
              addonIds: [],
            })
          ).status,
          400
        );
        assert.deepEqual(
          await read(
            await send("DELETE", {
              items: cartEntries(combined),
              target: "all",
            })
          ),
          EMPTY_CART
        );
      }
    );
    const edited = await read(
      await send("PATCH", { items: cartEntries(cart), id, quantity: 3 })
    );
    assert.deepEqual(edited.lines[0].item, { ...item, quantity: 3 });
    assert.equal(edited.total, 243);
    const merged = await read(
      await send("POST", { ...item, items: cartEntries(edited) })
    );
    assert.equal(merged.lines.length, 1);
    assert.equal(merged.lines[0].id, id);
    assert.equal(merged.count, 5);
    await db.productVariant.update({
      where: { id: variant.id },
      data: { price: 200 },
    });
    assert.equal((await refresh(merged)).total, 630);
    await db.product.update({
      where: { id: productId },
      data: { discountPercent: 100 },
    });
    assert.equal((await refresh(merged)).total, 130);
    const two = await read(
      await send("POST", { ...item, items: cartEntries(merged), addonIds: [] })
    );
    assert.equal(two.lines.length, 2);
    assert.equal(two.lines[1].lineTotal, 0);
    await db.addon.update({
      where: { id: addon.id },
      data: { isAvailable: false },
    });
    await assert.rejects(quoteOrder(restaurantId, [item]), { status: 409 });
    const stale = await refresh(two);
    assert.deepEqual(stale.unavailable, cartEntries(merged));
    assert.equal(stale.count, 2);
    assert.equal(stale.total, 30);
    assert.equal(
      (await send("PATCH", { items: cartEntries(stale), id, quantity: 1 }))
        .status,
      409
    );
    const valid = await read(
      await send("DELETE", { items: cartEntries(stale), target: "unavailable" })
    );
    assert.deepEqual(valid.unavailable, []);
    assert.equal(valid.lines[0].id, two.lines[1].id);
    await t.test(
      "excludes unavailable products, categories and variants, restores available ones",
      async () => {
        await db.productVariant.update({
          where: { id: variant.id },
          data: { isAvailable: false },
        });
        const hidden = await refresh(valid);
        assert.equal(hidden.total, 0);
        assert.equal(hidden.count, 0);
        assert.equal(hidden.unavailable.length, 1);
        await db.productVariant.update({
          where: { id: variant.id },
          data: { isAvailable: true },
        });
        await db.product.update({
          where: { id: productId },
          data: { isAvailable: false },
        });
        assert.deepEqual(await refresh(valid), hidden);
        await db.product.update({
          where: { id: productId },
          data: { isAvailable: true },
        });
        await db.category.update({
          where: { id: category.id },
          data: { isPublished: false },
        });
        assert.deepEqual(await refresh(valid), hidden);
        await db.category.update({
          where: { id: category.id },
          data: { isPublished: true },
        });
        assert.deepEqual(await refresh(hidden), valid);
        await db.restaurant.update({
          where: { id: restaurantId },
          data: { deliveryPrice: 0 },
        });
        const free = await refresh(valid);
        assert.equal(free.total, 0);
        assert.equal(free.count, 2);
        assert.equal(free.discount, 400);
      }
    );
    const remove = { target: "line", id: valid.lines[0].id };
    assert.deepEqual(
      await read(
        await send("DELETE", { items: cartEntries(valid), ...remove })
      ),
      EMPTY_CART
    );
    assert.equal((await send("DELETE", { items: [], ...remove })).status, 404);
    await db.restaurant.update({
      where: { id: restaurantId },
      data: { status: "SUSPENDED" },
    });
    assert.equal((await send("POST", add)).status, 404);
  } finally {
    await systemDb.product.deleteMany({ where: { restaurantId: { in: ids } } });
    await systemDb.restaurant.deleteMany({ where: { id: { in: ids } } });
    await systemDb.$disconnect();
  }
});
