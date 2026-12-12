import type { SuperAdminDb } from "@/lib/prisma";
import type { ResolvedSearchPaginationQuery } from "@/api-contracts";
import type { UserRepository } from "@/app/api/users/types";
import type { Prisma } from "@/app/generated/prisma/client";
import { getOffsetPagination, readPage } from "@/app/api/common/list-query";
import {
  getRestaurantDb,
  findSuperAdminByEmail,
  findSuperAdminById,
} from "@/lib/prisma";

const restaurantUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  restaurantId: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  restaurant: { select: { id: true, name: true } },
} satisfies Prisma.UserSelect;

const staffScope = {
  restaurantId: { not: null },
  role: { in: ["OWNER", "EMPLOYEE"] },
} satisfies Prisma.UserWhereInput;

function findUserPage(
  db: SuperAdminDb | ReturnType<typeof getRestaurantDb>,
  query: ResolvedSearchPaginationQuery,
  scope: Prisma.UserWhereInput,
  searchRestaurant: boolean
) {
  const { search } = query;
  const where: Prisma.UserWhereInput = { ...scope };
  if (search) {
    const contains = { contains: search, mode: "insensitive" as const };
    where.OR = [
      { name: contains },
      { email: contains },
      { phone: { contains: search } },
    ];
    if (searchRestaurant) where.OR.push({ restaurant: { name: contains } });
  }
  return readPage(
    db,
    db.user.findMany({
      where,
      select: restaurantUserSelect,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...getOffsetPagination(query),
    }),
    db.user.count({ where })
  );
}

export const userRepository: UserRepository = {
  findSuperAdminByEmail,
  findSuperAdminById,
  findRestaurantUserPage: (db, query) =>
    findUserPage(db, query, staffScope, true),
  findRestaurantUserById: async (db, userId) => {
    return db.user.findFirst({
      where: {
        id: userId,
        ...staffScope,
      },
      select: restaurantUserSelect,
    });
  },
  createRestaurantUser: async (db, data) => {
    return db.user.create({
      data,
      select: restaurantUserSelect,
    });
  },
  updateRestaurantUser: async (db, userId, data) => {
    return db.user.update({
      where: {
        id: userId,
        ...staffScope,
      },
      data,
      select: restaurantUserSelect,
    });
  },
  deleteRestaurantUser: async (db, userId) => {
    return db.user.delete({
      where: {
        id: userId,
        ...staffScope,
      },
      select: restaurantUserSelect,
    });
  },
  findEmployeePage: (restaurantId, query) =>
    findUserPage(
      getRestaurantDb(restaurantId),
      query,
      { role: "EMPLOYEE" },
      false
    ),
  findEmployeeById: (restaurantId, employeeId) =>
    getRestaurantDb(restaurantId).user.findFirst({
      where: { id: employeeId, role: "EMPLOYEE" },
      select: restaurantUserSelect,
    }),
  createEmployee: (restaurantId, data) =>
    getRestaurantDb(restaurantId).user.create({
      data: {
        ...data,
        role: "EMPLOYEE",
        isActive: true,
      },
      select: restaurantUserSelect,
    }),
  updateEmployee: (restaurantId, employeeId, data) =>
    getRestaurantDb(restaurantId).user.update({
      where: { id: employeeId, role: "EMPLOYEE" },
      data,
      select: restaurantUserSelect,
    }),
  updateEmployeeStatus: (restaurantId, employeeId, isActive) =>
    getRestaurantDb(restaurantId).user.update({
      where: { id: employeeId, role: "EMPLOYEE" },
      data: { isActive },
      select: restaurantUserSelect,
    }),
};
