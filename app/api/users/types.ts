import type { SuperAdminDb } from "@/lib/prisma";
import type { Page } from "@/app/api/common/list-query";
import type {
  CreateEmployeeRequest,
  CreateRestaurantUserRequest,
  ResolvedSearchPaginationQuery,
  UpdateEmployeeRequest,
  UpdateRestaurantUserRequest,
} from "@/api-contracts";
import type { Restaurant, User } from "@/app/generated/prisma/client";

export type RestaurantUser = Omit<User, "password" | "authVersion"> & {
  restaurant: Pick<Restaurant, "id" | "name"> | null;
};

export type RestaurantUserPage = Page<RestaurantUser>;

export interface UserRepository {
  findSuperAdminByEmail(email: string): Promise<User | null>;
  findSuperAdminById(id: string): Promise<Omit<User, "password"> | null>;
  findRestaurantUserPage(
    db: SuperAdminDb,
    pagination: ResolvedSearchPaginationQuery
  ): Promise<RestaurantUserPage>;
  findRestaurantUserById(
    db: SuperAdminDb,
    userId: string
  ): Promise<RestaurantUser | null>;
  createRestaurantUser(
    db: SuperAdminDb,
    data: CreateRestaurantUserRequest & { password: string }
  ): Promise<RestaurantUser>;
  updateRestaurantUser(
    db: SuperAdminDb,
    userId: string,
    data: Omit<UpdateRestaurantUserRequest, "password"> & {
      password?: string;
    }
  ): Promise<RestaurantUser>;
  deleteRestaurantUser(
    db: SuperAdminDb,
    userId: string
  ): Promise<RestaurantUser>;
  findEmployeePage(
    restaurantId: string,
    pagination: ResolvedSearchPaginationQuery
  ): Promise<RestaurantUserPage>;
  findEmployeeById(
    restaurantId: string,
    employeeId: string
  ): Promise<RestaurantUser | null>;
  createEmployee(
    restaurantId: string,
    data: CreateEmployeeRequest & { password: string }
  ): Promise<RestaurantUser>;
  updateEmployee(
    restaurantId: string,
    employeeId: string,
    data: UpdateEmployeeRequest
  ): Promise<RestaurantUser>;
  updateEmployeeStatus(
    restaurantId: string,
    employeeId: string,
    isActive: boolean
  ): Promise<RestaurantUser>;
}

export interface TokenService {
  createAccessToken(user: Pick<User, "id" | "role">): Promise<string>;
  createRefreshToken(user: Pick<User, "id" | "role">): Promise<string>;
  verifyAccessToken(token: string): Promise<string>;
  verifyRefreshToken(token: string): Promise<string>;
}
