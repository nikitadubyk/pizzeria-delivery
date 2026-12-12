import assert from "node:assert/strict";
import { it } from "node:test";
import { restaurantAuth } from "@/app/api/admin/auth.service";
import { userService } from "@/app/api/users/user.service";
import { PATCH } from "./route";

it("authenticates once per status change and only uses the signed restaurant", async (t) => {
  const identity = {
    id: "owner",
    role: "OWNER" as const,
    name: "Owner",
    restaurant: { id: "pizza-a", name: "Pizza" },
  };
  const auth = t.mock.method(
    restaurantAuth,
    "authenticate",
    async () => identity
  );
  const write = t.mock.method(
    userService,
    "updateEmployeeStatus",
    async (restaurantId: string, id: string, isActive: boolean) => ({
      restaurantId,
      id,
      isActive,
      role: "EMPLOYEE",
      restaurant: identity.restaurant,
      name: "Staff",
      phone: "+79991234567",
      email: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  );
  for (const isActive of [false, true]) {
    const response = await PATCH(
      new Request("http://localhost/api/admin/employees/employee/status", {
        method: "PATCH",
        headers: { authorization: "Bearer test" },
        body: JSON.stringify({
          isActive,
          restaurantId: "pizza-b",
          role: "OWNER",
        }),
      }),
      { params: Promise.resolve({ employeeId: "employee" }) }
    );
    assert.equal(response.status, 200);
    assert.equal((await response.json()).isActive, isActive);
    assert.deepEqual(write.mock.calls.at(-1)?.arguments, [
      "pizza-a",
      "employee",
      isActive,
    ]);
  }
  assert.equal(auth.mock.callCount(), 2);
  assert.equal(write.mock.callCount(), 2);
});

it("checks access before reading a malformed body", async (t) => {
  const write = t.mock.method(userService, "updateEmployeeStatus", async () =>
    assert.fail("unexpected write")
  );
  const request = new Request(
    "http://localhost/api/admin/employees/employee/status",
    { method: "PATCH", body: "{" }
  );
  const response = await PATCH(request, {
    params: Promise.resolve({ employeeId: "employee" }),
  });
  assert.equal(response.status, 401);
  assert.equal(request.bodyUsed, false);
  assert.equal(write.mock.callCount(), 0);
});
