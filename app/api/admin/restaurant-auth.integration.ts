import { quoteOrder } from "@/lib/pricing/quote-order";
import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { systemDb } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/crypto";

async function main(): Promise<void> {
  const base = "http://localhost:3100";
  const suffix = randomUUID();
  const ids: string[] = [];
  const password = `test-${suffix}`;
  const passwordHash = await hashPassword(password);
  const phoneBase = randomInt(1000000000, 9000000000);
  const slug = (point: string) => `test-${point}-${suffix}`;
  const adminPath = (point: string) => `/r/${slug(point)}/admin`;
  const request = (path: string, token?: string) =>
    fetch(`${base}${path}`, {
      redirect: "manual",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  try {
    for (const point of ["a", "b"]) {
      const restaurant = await systemDb.restaurant.create({
        data: {
          name: `Integration ${point} ${suffix}`,
          slug: slug(point),
        },
      });
      ids.push(restaurant.id);
      await systemDb.user.create({
        data: {
          restaurantId: restaurant.id,
          role: "OWNER",
          name: `Owner ${point}`,
          phone: `+7${phoneBase + ids.length}`,
          email: `${point}-${suffix}@example.com`,
          password: passwordHash,
        },
      });
    }
    const employee = await systemDb.user.create({
      data: {
        restaurantId: ids[0],
        role: "EMPLOYEE",
        name: "Employee A",
        email: `employee-${suffix}@example.com`,
        phone: `+7${phoneBase + 3}`,
        password: passwordHash,
      },
    });
    const loginRequest = (
      point: string,
      login = `${point}-${suffix}@example.com`
    ) =>
      fetch(`${base}/api/admin/login?slug=${slug(point)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password, restaurantId: ids[1] }),
      });
    const login = async (point: string, login?: string) => {
      const response = await loginRequest(point, login);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("set-cookie"), null);
      return (await response.json()).accessToken as string;
    };
    assert.equal(
      (await loginRequest("b", `a-${suffix}@example.com`)).status,
      401
    );
    const ownerToken = await login("a");
    const otherToken = await login("b");
    const employeeToken = await login("a", employee.email!);
    const category = await systemDb.category.create({
      data: { restaurantId: ids[0], name: "Пицца", isPublished: true },
    });
    const product = await systemDb.product.create({
      data: {
        restaurantId: ids[0],
        categoryId: category.id,
        name: "Пицца",
        isAvailable: true,
        variants: { create: { price: 30_000 } },
      },
    });
    const productPath = `/api/admin/products/${product.id}`;
    const detail = await (await request(productPath, ownerToken)).json();
    assert.equal(detail.imageRevision, 0);
    assert(!("imageKey" in detail));
    const productPage = await (
      await request("/api/admin/products", ownerToken)
    ).json();
    assert.equal(productPage.items.length, 1);
    assert.deepEqual(productPage.items[0].variants, [{ isAvailable: true }]);
    assert(!("addons" in productPage.items[0]));
    assert.equal(
      (await request("/api/admin/products?page=1000000", ownerToken)).status,
      400
    );
    const selection = {
      productId: product.id,
      variantId: detail.variants[0].id,
      quantity: 2,
      unitPrice: 1,
    };
    const quote = await quoteOrder(ids[0], [selection]);
    assert.equal(quote.total, 60000);
    assert.equal(quote.lines[0].unitPrice, 30000);
    await assert.rejects(quoteOrder(ids[1], [selection]), { status: 409 });
    await assert.rejects(
      quoteOrder(ids[0], [{ ...selection, addonIds: ["unknown"] }]),
      { status: 409 }
    );
    const write = async (path: string, method: string, body?: object) =>
      fetch(base + path, {
        method,
        headers: {
          Authorization: `Bearer ${ownerToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
    const removeImage = () =>
      write(productPath + "/image?imageRevision=0", "DELETE");
    assert.equal((await write(productPath + "/image", "DELETE")).status, 400);
    const removed = await removeImage();
    assert.equal(removed.status, 200, await removed.clone().text());
    assert.equal((await removed.json()).imageRevision, 1);
    assert.equal((await removeImage()).status, 409);
    const created = await write("/api/admin/products", "POST", {
      categoryId: category.id,
      name: "Второй",
      variants: [{ price: 1000 }],
    });
    assert.equal(created.status, 201, await created.clone().text());
    const second = await created.json();
    assert.equal(second.sortOrder, 1000);
    const secondPath = "/api/admin/products/" + second.id;
    const updated = await write(secondPath, "PATCH", {
      variants: [
        { id: second.variants[0].id, name: "Small", price: 1100 },
        { name: "Large", price: 1500 },
      ],
    });
    assert.equal(updated.status, 200, await updated.clone().text());
    const changedVariants = (await updated.json()).variants;
    assert.equal(changedVariants[0].id, second.variants[0].id);
    assert.equal(changedVariants[1].price, 1500);
    const renamed = await write(secondPath, "PATCH", {
      name: "Новое название",
    });
    assert.equal(renamed.status, 200, await renamed.clone().text());
    assert.deepEqual((await renamed.json()).variants, changedVariants);
    const positionPath = productPath + "/position";
    const move = { direction: "down", neighborId: second.id };
    for (let i = 0; i < 2; i++) {
      const response = await write(positionPath, "PATCH", move);
      assert.equal(response.status, 200, await response.clone().text());
    }
    const reordered = await (
      await request("/api/admin/products", ownerToken)
    ).json();
    assert.equal(reordered.items[0].id, second.id);
    assert.equal(
      (await write(positionPath, "PATCH", { ...move, neighborId: "stale" }))
        .status,
      409
    );
    const productPatch = (path: string, token: string, isAvailable: boolean) =>
      fetch(`${base}${path}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ isAvailable }),
      });
    const isOnStorefront = async () => {
      const response = await request(`/r/${slug("a")}`);
      assert.equal(response.status, 200);
      return (await response.text()).includes(`id="product-${product.id}"`);
    };
    assert.equal(await isOnStorefront(), true);
    const visibilityPath = `${productPath}/availability`;
    for (const isAvailable of [false, true]) {
      const response = await productPatch(
        visibilityPath,
        employeeToken,
        isAvailable
      );
      assert.equal(response.status, 200, await response.clone().text());
      const changed = await response.json();
      assert.equal(changed.isAvailable, isAvailable);
      assert.deepEqual(Object.keys(changed).sort(), [
        "id",
        "isAvailable",
        "updatedAt",
      ]);
      if (!isAvailable)
        await assert.rejects(quoteOrder(ids[0], [selection]), { status: 409 });
      assert.equal(await isOnStorefront(), isAvailable);
    }
    assert.equal(
      (await productPatch(productPath, employeeToken, false)).status,
      403
    );
    assert.equal(
      (await productPatch(visibilityPath, otherToken, false)).status,
      404
    );
    assert.equal(await isOnStorefront(), true);
    for (const duplicate of [
      { email: employee.email!.toUpperCase(), phone: `+7${phoneBase + 4}` },
      { email: `duplicate-${suffix}@example.com`, phone: employee.phone },
    ]) {
      await assert.rejects(
        systemDb.user.create({
          data: {
            restaurantId: ids[1],
            role: "EMPLOYEE",
            password: passwordHash,
            ...duplicate,
          },
        }),
        { code: "P2002" }
      );
    }
    await systemDb.user.update({
      where: { id: employee.id },
      data: { name: "Updated employee" },
    });
    assert.equal((await request("/api/admin/me", employeeToken)).status, 200);

    assert.equal((await request("/api/admin/me")).status, 401);
    const oldCookie = await fetch(`${base}/api/admin/me`, {
      headers: { cookie: `pizzeria_restaurant_session=${ownerToken}` },
    });
    assert.equal(oldCookie.status, 401);
    const invalid = await loginRequest("a", "invalid");
    assert.equal(invalid.status, 400);
    const loginPage = await request(`${adminPath("a")}/login`);
    assert.equal(loginPage.status, 200);
    assert(!(await loginPage.text()).includes('name="slug"'));
    assert.equal((await request("/admin")).status, 404);
    assert.equal((await request("/admin/login")).status, 404);
    assert.equal((await request(`${adminPath("missing")}/login`)).status, 404);
    for (const [token, id, point] of [
      [ownerToken, ids[0], "a"],
      [otherToken, ids[1], "b"],
    ]) {
      const me = await request("/api/admin/me", token);
      assert.equal(me.status, 200);
      assert.equal((await me.json()).restaurant.id, id);
      const injected = await request(
        `/api/admin/me?restaurantId=${ids[1]}`,
        token
      );
      assert.equal((await injected.json()).restaurant.id, id);
      assert.equal((await request(adminPath(point), token)).status, 200);
    }
    assert.equal(
      (await request(`${adminPath("a")}/menu`, employeeToken)).status,
      200
    );
    assert.equal(
      (await request("/api/super-admin/me", employeeToken)).status,
      401
    );
    const setStatus = (
      token: string,
      isActive: boolean,
      userId = employee.id
    ) =>
      fetch(`${base}/api/admin/employees/${userId}/status`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ isActive, restaurantId: ids[1], role: "OWNER" }),
      });
    const page = await request(
      "/api/admin/employees?page=1&limit=1",
      ownerToken
    );
    assert.equal(page.status, 200);
    const { items, pagination } = await page.json();
    assert.deepEqual(pagination, {
      page: 1,
      limit: 1,
      total: 1,
      totalPages: 1,
    });
    assert.equal(items[0].id, employee.id);
    assert.equal("password" in items[0], false);
    const owner = await (await request("/api/admin/me", ownerToken)).json();
    assert.equal((await setStatus(employeeToken, false)).status, 403);
    assert.equal((await setStatus(otherToken, false)).status, 404);
    assert.equal((await setStatus(ownerToken, false, owner.id)).status, 404);
    assert.equal((await request("/api/admin/me", employeeToken)).status, 200);
    for (const active of [false, true]) {
      const result = await setStatus(ownerToken, active);
      assert.equal(result.status, 200, await result.clone().text());
      const changed = await result.json();
      assert.equal(changed.isActive, active);
      assert.equal(changed.role, "EMPLOYEE");
      assert.equal(changed.restaurantId, ids[0]);
      assert.equal((await request("/api/admin/me", employeeToken)).status, 401);
    }
    const freshToken = await login("a", employee.email!);
    await systemDb.user.update({
      where: { id: employee.id },
      data: { password: await hashPassword(`${password}-new`) },
    });
    assert.equal((await request("/api/admin/me", freshToken)).status, 401);
    await systemDb.restaurant.update({
      where: { id: ids[0] },
      data: { status: "SUSPENDED" },
    });
    assert.equal((await request("/api/admin/me", ownerToken)).status, 401);
    assert.equal((await request("/api/admin/me", otherToken)).status, 200);
    console.log(
      "PASS: production pages/API, two PostgreSQL tenants, product visibility, role checks and active-session blocking"
    );
  } finally {
    try {
      for (const id of ids) {
        await systemDb.product.deleteMany({ where: { restaurantId: id } });
        await systemDb.restaurant.deleteMany({
          where: { id, slug: { endsWith: suffix } },
        });
      }
    } finally {
      await systemDb.$disconnect();
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
