// Run against the local Next server with node --env-file=.env --import tsx --test app/api/cart/cart.integration.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { it } from "node:test";
import { cartEntries, EMPTY_CART, type CartDto } from "@/api-contracts/cart";
import { RESTAURANT_SLUG_HEADER } from "@/api-contracts/restaurants";
import { getRestaurantDb, systemDb } from "@/lib/prisma";
import { sendCode } from "../customer-auth/auth.service";
import { issueCaptcha } from "../customer-auth/captcha";
import { solveCaptcha } from "@/components/customer-auth/solve-captcha";
import { cleanupCustomerSessions } from "@/lib/auth/customer-session-cleanup";
import { cleanupGuestCarts } from "@/lib/cart/guest-cart-cleanup";
import { quoteOrder } from "@/lib/pricing/quote-order";

const origin = "http://127.0.0.1:" + (process.env.CART_TEST_PORT ?? "3000");

async function request(
  slug: string | undefined,
  method: string,
  body?: unknown,
  path = "",
  cookie = ""
) {
  const response = await fetch(
    origin +
      "/api/" +
      (path.startsWith("customer-auth/") ? path : "cart" + path),
    {
      method,
      body: JSON.stringify(body),
      headers: {
        origin,
        cookie,
        "Content-Type": "application/json",
        ...(slug !== undefined && { [RESTAURANT_SLUG_HEADER]: slug }),
      },
    }
  );
  if (!response.ok) assert.equal(response.headers.has("set-cookie"), false);
  return response;
}
async function read(response: Response): Promise<CartDto> {
  const data = await response.json();
  assert.equal(response.status, 200, JSON.stringify(data));
  assert.equal(response.headers.get("cache-control"), "no-store");
  return data;
}

function cookieFrom(response: Response, name: string) {
  const value = response.headers
    .getSetCookie()
    .find((entry) => entry.startsWith(name + "="));
  assert.ok(value?.includes("HttpOnly"));
  return value!.split(";")[0];
}

it("persists carts per guest and customer and prices against the live menu", async (t) => {
  const url = new URL(process.env.DATABASE_URL!);
  assert.ok(
    ["localhost", "127.0.0.1"].includes(url.hostname) &&
      url.pathname === "/pizzeria_delivery"
  );
  assert.equal(process.env.CUSTOMER_AUTH_PROVIDER ?? "mock", "mock");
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
    let cookie = "";
    const send = (method: string, body: unknown) =>
      request(slug, method, body, "", cookie);
    const refresh = async (session = cookie, tenant = slug) =>
      read(await request(tenant, "POST", {}, "/refresh", session));
    const add = item;
    await t.test(
      "resolves the restaurant only from X-Restaurant-Slug",
      async () => {
        const query = "?slug=" + slug;
        assert.equal(
          (await request(undefined, "POST", add, query)).status,
          400
        );
        assert.equal(
          (await request(undefined, "POST", {}, "/refresh" + query)).status,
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
          { ...item, items: [] },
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
            origin,
            "content-type": "application/json",
            [RESTAURANT_SLUG_HEADER]: slug,
          },
          body: "{",
        });
        assert.equal(malformed.status, 400);
      }
    );
    const added = await send("POST", add);
    const cart = await read(added);
    const guestName = "cart-" + restaurantId;
    cookie = cookieFrom(added, guestName);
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
      "restores a guest cart only with its own cookie and tenant",
      async () => {
        assert.deepEqual(await refresh(), cart);
        assert.deepEqual(await refresh(""), EMPTY_CART);
        assert.deepEqual(
          await refresh(cookie.replace(restaurantId, ids[1]), other),
          EMPTY_CART
        );
        assert.equal(
          (await request(slug, "PATCH", { id, quantity: 1 })).status,
          404
        );
        assert.equal(
          (
            await request(
              slug,
              "POST",
              { items: cartEntries(cart) },
              "/refresh",
              cookie
            )
          ).status,
          400
        );
        const page = await fetch(origin + "/r/" + slug, {
          headers: { cookie },
        });
        assert.equal(page.status, 200);
        assert.match(await page.text(), /aria-label="Корзина, /);
        const crossSite = await fetch(origin + "/api/cart", {
          method: "POST",
          headers: {
            cookie,
            origin: "https://other.test",
            [RESTAURANT_SLUG_HEADER]: slug,
          },
          body: JSON.stringify(item),
        });
        assert.equal(crossSite.status, 403);
      }
    );
    await t.test(
      "merges edited lines, rejects overflow and clears the cart",
      async () => {
        const secondGuest = await request(slug, "POST", {
          ...add,
          addonIds: [],
          quantity: 97,
        });
        const secondCookie = cookieFrom(secondGuest, guestName);
        const send = (method: string, body: unknown) =>
          request(slug, method, body, "", secondCookie);
        const two = await read(await send("POST", item));
        const combined = await read(
          await send("PATCH", {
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
              addonIds: [],
            })
          ).status,
          400
        );
        assert.deepEqual(
          await read(
            await send("DELETE", {
              target: "all",
            })
          ),
          EMPTY_CART
        );
      }
    );
    const edited = await read(await send("PATCH", { id, quantity: 3 }));
    assert.deepEqual(edited.lines[0].item, { ...item, quantity: 3 });
    assert.equal(edited.total, 243);
    const merged = await read(await send("POST", item));
    assert.equal(merged.lines.length, 1);
    assert.equal(merged.lines[0].id, id);
    assert.equal(merged.count, 5);
    await db.productVariant.update({
      where: { id: variant.id },
      data: { price: 200 },
    });
    assert.equal((await refresh()).total, 630);
    await db.product.update({
      where: { id: productId },
      data: { discountPercent: 100 },
    });
    assert.equal((await refresh()).total, 130);
    const two = await read(await send("POST", { ...item, addonIds: [] }));
    assert.equal(two.lines.length, 2);
    assert.equal(two.lines[1].lineTotal, 0);
    await db.addon.update({
      where: { id: addon.id },
      data: { isAvailable: false },
    });
    await assert.rejects(quoteOrder(restaurantId, [item]), { status: 409 });
    const stale = await refresh();
    assert.deepEqual(stale.unavailable, cartEntries(merged));
    assert.equal(stale.count, 2);
    assert.equal(stale.total, 30);
    assert.equal((await send("PATCH", { id, quantity: 1 })).status, 409);
    const valid = await read(await send("DELETE", { target: "unavailable" }));
    assert.deepEqual(valid.unavailable, []);
    assert.equal(valid.lines[0].id, two.lines[1].id);
    await t.test(
      "excludes unavailable products, categories and variants, restores available ones",
      async () => {
        await db.productVariant.update({
          where: { id: variant.id },
          data: { isAvailable: false },
        });
        const hidden = await refresh();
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
        assert.deepEqual(await refresh(), hidden);
        await db.product.update({
          where: { id: productId },
          data: { isAvailable: true },
        });
        await db.category.update({
          where: { id: category.id },
          data: { isPublished: false },
        });
        assert.deepEqual(await refresh(), hidden);
        await db.category.update({
          where: { id: category.id },
          data: { isPublished: true },
        });
        assert.deepEqual(await refresh(), valid);
        await db.restaurant.update({
          where: { id: restaurantId },
          data: { deliveryPrice: 0 },
        });
        const free = await refresh();
        assert.equal(free.total, 0);
        assert.equal(free.count, 2);
        assert.equal(free.discount, 400);
      }
    );
    const remove = { target: "line", id: valid.lines[0].id };
    assert.deepEqual(await read(await send("DELETE", remove)), EMPTY_CART);
    assert.equal((await send("DELETE", remove)).status, 404);
    assert.deepEqual(await refresh(), EMPTY_CART);
    await t.test(
      "replaces the account cart with the exact guest cart and preserves it on login without a guest cart",
      async () => {
        const plain = { ...item, addonIds: [] };
        const phone = "+79161234567";
        const login = async (guest: string) => {
          await db.phoneVerification.updateMany({
            data: { retryAt: new Date(0) },
          });
          const input = { phone, requestId: randomUUID() };
          const captchaToken = await solveCaptcha(
            await issueCaptcha(restaurantId, input)
          );
          const { attemptId, mockCode } = await sendCode(
            restaurantId,
            { ...input, captchaToken },
            "127.0.0.1"
          );
          assert.ok(mockCode);
          const verify = (code: string) =>
            request(
              slug,
              "POST",
              { attemptId, code },
              "customer-auth/verify",
              guest
            );
          const before = await refresh(guest);
          assert.equal(
            (await verify(mockCode === "0000" ? "1111" : "0000")).status,
            400
          );
          assert.deepEqual(await refresh(guest), before);
          const response = await verify(mockCode);
          assert.equal(response.status, 200, await response.text());
          if (guest)
            assert.equal(cookieFrom(response, guestName), guestName + "=");
          assert.deepEqual(await refresh(guest), EMPTY_CART);
          return cookieFrom(response, "customer-" + restaurantId);
        };
        const firstGuest = cookieFrom(
          await request(slug, "POST", plain),
          guestName
        );
        const firstSession = await login(firstGuest);
        assert.equal((await refresh(firstSession)).count, 2);
        await db.addon.update({
          where: { id: addon.id },
          data: { isAvailable: true },
        });
        const existing = await read(
          await request(slug, "POST", item, "", firstSession)
        );
        assert.equal(existing.lines.length, 2);
        const otherGuest = cookieFrom(
          await request(slug, "POST", { ...item, quantity: 4 }),
          guestName
        );
        const guestCart = await refresh(otherGuest);
        assert.equal(guestCart.count, 4);
        const checkout = (cookie: string, tenant = slug) =>
          fetch(origin + "/r/" + tenant + "/checkout", {
            headers: { cookie },
            redirect: "manual",
          });
        const guestPage = await checkout(otherGuest);
        assert.equal(guestPage.status, 307);
        assert.equal(guestPage.headers.get("location"), "/r/" + slug);
        const secondSession = await login(otherGuest);
        const checkoutPage = await checkout(secondSession);
        assert.equal(checkoutPage.status, 200);
        assert.match(
          await checkoutPage.text(),
          /<h1[^>]*>Оформление заказа<\/h1>/
        );
        assert.equal((await checkout(secondSession, other)).status, 307);
        assert.deepEqual(await refresh(secondSession), guestCart);
        assert.deepEqual(await refresh(firstSession), guestCart);
        const returningSession = await login("");
        assert.deepEqual(await refresh(returningSession), guestCart);
        const page = await fetch(origin + "/r/" + slug, {
          headers: { cookie: secondSession },
        });
        assert.equal(page.status, 200);
        assert.match(await page.text(), /aria-label="Корзина, /);
        const parallel = await Promise.all(
          [firstSession, secondSession].map(async (session) =>
            read(await request(slug, "POST", plain, "", session))
          )
        );
        assert.deepEqual(parallel.map((c) => c.count).sort(), [6, 8]);
        assert.equal(
          (
            await request(
              slug,
              "DELETE",
              undefined,
              "customer-auth/session",
              secondSession
            )
          ).status,
          200
        );
        assert.deepEqual(await refresh(secondSession), EMPTY_CART);
        assert.equal((await checkout(secondSession)).status, 307);
        assert.deepEqual(await refresh(""), EMPTY_CART);
        assert.equal((await refresh(firstSession)).count, 8);
        const expired = cookieFrom(
          await request(slug, "POST", plain),
          guestName
        );
        await db.cart.updateMany({
          where: { customerId: null },
          data: { expiresAt: new Date(0) },
        });
        assert.deepEqual(await refresh(expired), EMPTY_CART);
        const cutoff = { date: new Date() };
        await cleanupCustomerSessions(cutoff, restaurantId);
        assert.equal(await db.cart.count(), 2);
        assert.equal(await cleanupGuestCarts(cutoff, ids[1]), 0);
        assert.equal(await cleanupGuestCarts(cutoff, restaurantId), 1);
        assert.equal(await cleanupGuestCarts(cutoff, restaurantId), 0);
        assert.equal(await db.cart.count(), 1);
        assert.equal((await refresh(firstSession)).count, 8);
      }
    );
    await db.restaurant.update({
      where: { id: restaurantId },
      data: { status: "SUSPENDED" },
    });
    assert.equal((await send("POST", add)).status, 404);
  } finally {
    await systemDb.verificationAttempt.deleteMany({
      where: { restaurantId: { in: ids } },
    });
    await systemDb.product.deleteMany({ where: { restaurantId: { in: ids } } });
    await systemDb.restaurant.deleteMany({ where: { id: { in: ids } } });
    await systemDb.$disconnect();
  }
});
