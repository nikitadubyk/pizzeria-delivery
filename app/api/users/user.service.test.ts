import { hashPassword, verifyPassword } from "@/lib/auth/crypto";
import type { SuperAdminDb } from "@/lib/prisma";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { Prisma, type User } from "@/app/generated/prisma/client";
import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import bcrypt from "bcryptjs";
import dayjs from "dayjs";

import { UserService, userService } from "./user.service";
import type { RestaurantUser, TokenService, UserRepository } from "./types";

const createSuperAdmin = (overrides: Partial<User> = {}): User => ({
  id: "super-admin-id",
  restaurantId: null,
  phone: null,
  email: "admin@example.com",
  name: "Super Admin",
  password: "",
  role: "SUPER_ADMIN",
  isActive: true,
  authVersion: 0,
  createdAt: dayjs("2026-01-01T00:00:00Z").toDate(),
  updatedAt: dayjs("2026-01-01T00:00:00Z").toDate(),
  ...overrides,
});

const createRestaurantUser = (
  overrides: Partial<RestaurantUser> = {}
): RestaurantUser => ({
  ...createSuperAdmin({
    id: "user-id",
    restaurantId: "restaurant-id",
    phone: "+79991234567",
    email: "user@example.com",
    role: "EMPLOYEE",
  }),
  restaurant: { id: "restaurant-id", name: "Pizza Place" },
  ...overrides,
});

const tokenService: TokenService = {
  createAccessToken: async () => "access-token",
  createRefreshToken: async () => "refresh-token",
  verifyAccessToken: async () => "super-admin-id",
  verifyRefreshToken: async () => "super-admin-id",
};

const emptyRepository: UserRepository = {
  findSuperAdminByEmail: async () => null,
  findSuperAdminById: async () => null,
  findRestaurantUserPage: async () => ({ items: [], total: 0 }),
  findRestaurantUserById: async () => null,
  createRestaurantUser: async () => {
    throw new Error("Not implemented in this test");
  },
  updateRestaurantUser: async () => {
    throw new Error("Not implemented in this test");
  },
  deleteRestaurantUser: async () => {
    throw new Error("Not implemented in this test");
  },
  findEmployeePage: async () => ({ items: [], total: 0 }),
  findEmployeeById: async () => null,
  createEmployee: async () => {
    throw new Error("Not implemented in this test");
  },
  updateEmployee: async () => {
    throw new Error("Not implemented in this test");
  },
  updateEmployeeStatus: async () => {
    throw new Error("Not implemented in this test");
  },
};

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError("Repository error", {
    code,
    clientVersion: "test",
  });

const userInput = {
  restaurantId: "restaurant-id",
  name: "Анна Иванова",
  phone: "+79991234567",
  email: "user@example.com",
  password: "strong-password",
  role: "OWNER" as const,
};

const adminDb = {} as SuperAdminDb;

describe("UserService", () => {
  it("hashes and verifies a password", async () => {
    const hash = await hashPassword("strong-password");

    assert.notEqual(hash, "strong-password");
    assert.equal(await verifyPassword("strong-password", hash), true);
    assert.equal(await verifyPassword("wrong-password", hash), false);
  });

  it("rejects an oversized UTF-8 password before hashing", async () => {
    await assert.rejects(hashPassword("я".repeat(37)), {
      status: HttpStatus.BAD_REQUEST,
    });
  });

  it("logs in a super admin and returns a token pair", async () => {
    const password = await hashPassword("strong-password");
    const repository: UserRepository = {
      ...emptyRepository,
      findSuperAdminByEmail: async (email) => {
        assert.equal(email, "admin@example.com");
        return createSuperAdmin({ password });
      },
      findSuperAdminById: async () => null,
    };
    const service = new UserService(repository, tokenService);

    const result = await service.login({
      email: "admin@example.com",
      password: "strong-password",
    });

    assert.equal(result.accessToken, "access-token");
    assert.equal(result.refreshToken, "refresh-token");
    assert.equal(result.user.role, "SUPER_ADMIN");
    assert.equal("password" in result.user, false);
  });

  it("returns a Russian error for an invalid password", async () => {
    const password = await hashPassword("strong-password");
    const service = new UserService(
      {
        ...emptyRepository,
        findSuperAdminByEmail: async () => createSuperAdmin({ password }),
        findSuperAdminById: async () => null,
      },
      tokenService
    );

    await assert.rejects(
      service.login({
        email: "admin@example.com",
        password: "wrong-password",
      }),
      (error: unknown) =>
        error instanceof ApiError &&
        error.message === "Неверный email или пароль"
    );
  });

  it("refreshes the token pair for an active super admin", async () => {
    const service = new UserService(
      {
        ...emptyRepository,
        findSuperAdminByEmail: async () => null,
        findSuperAdminById: async (id) => {
          assert.equal(id, "super-admin-id");
          return createSuperAdmin();
        },
      },
      tokenService
    );

    const result = await service.refresh({ refreshToken: "valid-token" });

    assert.deepEqual(result, {
      accessToken: "access-token",
      refreshToken: "refresh-token",
    });
  });

  it("returns the current active super admin", async () => {
    const service = new UserService(
      {
        ...emptyRepository,
        findSuperAdminByEmail: async () => null,
        findSuperAdminById: async () => createSuperAdmin(),
      },
      tokenService
    );

    const user = await service.getCurrentSuperAdmin("access-token");

    assert.equal(user.id, "super-admin-id");
    assert.equal(user.role, "SUPER_ADMIN");
    assert.equal("password" in user, false);
  });

  it("returns a page of restaurant users", async () => {
    const items = [createRestaurantUser()];
    const service = new UserService(
      {
        ...emptyRepository,
        findRestaurantUserPage: async (db, pagination) => {
          assert.equal(db, adminDb);
          assert.deepEqual(pagination, { page: 2, limit: 10 });
          return { items, total: 11 };
        },
      },
      tokenService
    );

    assert.deepEqual(
      await service.getRestaurantUserPage(adminDb, {
        page: 2,
        limit: 10,
      }),
      { items, total: 11 }
    );
  });

  it("creates a restaurant user with a hashed password", async () => {
    const service = new UserService(
      {
        ...emptyRepository,
        createRestaurantUser: async (db, data) => {
          assert.equal(db, adminDb);
          assert.notEqual(data.password, "strong-password");
          assert.equal(
            await bcrypt.compare("strong-password", data.password),
            true
          );
          return createRestaurantUser(data);
        },
      },
      tokenService
    );

    const user = await service.createRestaurantUser(adminDb, {
      restaurantId: "restaurant-id",
      name: "Анна Иванова",
      phone: "+79991234567",
      email: "user@example.com",
      password: "strong-password",
      role: "OWNER",
    });

    assert.equal(user.role, "OWNER");
  });

  it("updates a restaurant user and hashes a new password", async () => {
    const service = new UserService(
      {
        ...emptyRepository,
        findRestaurantUserById: async () => createRestaurantUser(),
        updateRestaurantUser: async (db, userId, data) => {
          assert.equal(db, adminDb);
          assert.equal(userId, "user-id");
          assert.ok(data.password);
          assert.notEqual(data.password, "new-strong-password");
          assert.equal(
            await bcrypt.compare("new-strong-password", data.password),
            true
          );
          return createRestaurantUser({ name: data.name ?? "Updated" });
        },
      },
      tokenService
    );

    const user = await service.updateRestaurantUser(adminDb, "user-id", {
      name: "Новое имя",
      password: "new-strong-password",
    });

    assert.equal(user.name, "Новое имя");
  });

  it("deletes a restaurant user", async () => {
    let deleted = false;
    const service = new UserService(
      {
        ...emptyRepository,
        findRestaurantUserById: async () => createRestaurantUser(),
        deleteRestaurantUser: async (db, userId) => {
          assert.equal(db, adminDb);
          assert.equal(userId, "user-id");
          deleted = true;
          return createRestaurantUser();
        },
      },
      tokenService
    );

    await service.deleteRestaurantUser(adminDb, "user-id");
    assert.equal(deleted, true);
  });

  it("scopes updates and deletes to restaurant staff in the write itself", async () => {
    const writes: unknown[] = [];
    const write = async ({ where }: { where: unknown }) => {
      writes.push(where);
      throw prismaError("P2025");
    };
    const db = {
      user: { update: write, delete: write },
    } as unknown as SuperAdminDb;
    await assert.rejects(
      userService.updateRestaurantUser(db, "target", { name: "Changed" }),
      { status: 404 }
    );
    await assert.rejects(userService.deleteRestaurantUser(db, "target"), {
      status: 404,
    });
    const scope = {
      id: "target",
      restaurantId: { not: null },
      role: { in: ["OWNER", "EMPLOYEE"] },
    };
    assert.deepEqual(writes, [scope, scope]);
  });

  it("maps P2002 to a conflict", async () => {
    const service = new UserService(
      {
        ...emptyRepository,
        createRestaurantUser: async () => {
          throw prismaError("P2002");
        },
      },
      tokenService
    );

    await assert.rejects(
      service.createRestaurantUser(adminDb, userInput),
      (error: unknown) =>
        error instanceof ApiError && error.status === HttpStatus.CONFLICT
    );
  });

  it("maps P2003 to a missing restaurant", async () => {
    const service = new UserService(
      {
        ...emptyRepository,
        createRestaurantUser: async () => {
          throw prismaError("P2003");
        },
      },
      tokenService
    );

    await assert.rejects(
      service.createRestaurantUser(adminDb, userInput),
      (error: unknown) =>
        error instanceof ApiError && error.status === HttpStatus.NOT_FOUND
    );
  });

  it("maps P2025 from update and delete to a missing user", async () => {
    const service = new UserService(
      {
        ...emptyRepository,
        findRestaurantUserById: async () => createRestaurantUser(),
        updateRestaurantUser: async () => {
          throw prismaError("P2025");
        },
        deleteRestaurantUser: async () => {
          throw prismaError("P2025");
        },
      },
      tokenService
    );

    for (const operation of [
      () =>
        service.updateRestaurantUser(adminDb, "user-id", {
          name: "Changed",
        }),
      () => service.deleteRestaurantUser(adminDb, "user-id"),
    ]) {
      await assert.rejects(
        operation(),
        (error: unknown) =>
          error instanceof ApiError && error.status === HttpStatus.NOT_FOUND
      );
    }
  });

  it("creates only an employee in the authenticated restaurant scope", async () => {
    const service = new UserService(
      {
        ...emptyRepository,
        createEmployee: async (restaurantId, data) => {
          assert.equal(restaurantId, "restaurant-id");
          assert.notEqual(data.password, "strong-password");
          assert.equal(
            await bcrypt.compare("strong-password", data.password),
            true
          );
          return createRestaurantUser({ ...data, restaurantId });
        },
      },
      tokenService
    );

    const employee = await service.createEmployee("restaurant-id", {
      name: "Анна Иванова",
      phone: "+79991234567",
      email: "employee@example.com",
      password: "strong-password",
    });

    assert.equal(employee.restaurantId, "restaurant-id");
  });

  it("maps guarded employee writes to 404 without a preliminary read", async () => {
    const write = async (restaurantId: string, employeeId: string) => {
      assert.equal(restaurantId, "restaurant-id");
      assert.equal(employeeId, "target");
      throw prismaError("P2025");
    };
    const service = new UserService(
      {
        ...emptyRepository,
        findEmployeeById: async () => assert.fail("unexpected employee read"),
        updateEmployee: write,
        updateEmployeeStatus: write,
      },
      tokenService
    );
    await assert.rejects(
      service.updateEmployee("restaurant-id", "target", { name: "Changed" }),
      { status: HttpStatus.NOT_FOUND, message: "Сотрудник не найден" }
    );
    await assert.rejects(
      service.updateEmployeeStatus("restaurant-id", "target", false),
      { status: HttpStatus.NOT_FOUND, message: "Сотрудник не найден" }
    );
  });
});
