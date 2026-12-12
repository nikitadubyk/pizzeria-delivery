import { ValidationError } from "yup";
import { errors } from "jose";
import {
  superAdminAccessSchema,
  superAdminRefreshSchema,
} from "./user.validation";
import type { SuperAdminDb } from "@/lib/prisma";
import {
  requireRecord,
  withRepositoryErrors,
} from "@/app/api/common/repository-errors";
import type {
  CreateEmployeeRequest,
  CreateRestaurantUserRequest,
  ResolvedSearchPaginationQuery,
  SuperAdminLoginRequest,
  SuperAdminLoginResponse,
  SuperAdminRefreshRequest,
  SuperAdminRefreshResponse,
  SuperAdminUserDto,
  UpdateEmployeeRequest,
  UpdateRestaurantUserRequest,
} from "@/api-contracts";
import { TokenSecret } from "@/app/api/users/config";
import { toSuperAdminUserDto } from "@/app/api/users/user.mapper";
import type {
  RestaurantUser,
  TokenService,
  UserRepository,
} from "@/app/api/users/types";
import type { User } from "@/app/generated/prisma/client";
import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import { hashPassword, verifyPassword } from "@/lib/auth/crypto";
import { JwtService } from "@/lib/auth/jwt.service";
import { userRepository } from "./user.repository";
export type { TokenService, UserRepository } from "@/app/api/users/types";

class JwtTokenService implements TokenService {
  private readonly access = new JwtService({
    secret: TokenSecret.ACCESS_TOKEN,
  });
  private readonly refresh = new JwtService({
    secret: TokenSecret.REFRESH_TOKEN,
  });

  createAccessToken(user: Pick<User, "id" | "role">) {
    return this.access.sign(user.id, { role: user.role, type: "access" }, "1h");
  }

  createRefreshToken(user: Pick<User, "id" | "role">) {
    return this.refresh.sign(user.id, { type: "refresh" }, "30d");
  }

  private async verify(
    token: string,
    kind: "access" | "refresh"
  ): Promise<string> {
    const schema =
      kind === "access" ? superAdminAccessSchema : superAdminRefreshSchema;
    try {
      const payload = await this[kind].verify(token);
      return (await schema.validate(payload)).sub;
    } catch (error) {
      if (
        !(error instanceof errors.JOSEError) &&
        !(error instanceof ValidationError)
      ) {
        throw error;
      }
    }
    const label = kind === "access" ? "Access" : "Refresh";
    throw new ApiError(
      `${label} token недействителен или истёк`,
      HttpStatus.UNAUTHORIZED
    );
  }

  verifyAccessToken(token: string) {
    return this.verify(token, "access");
  }

  verifyRefreshToken(token: string) {
    return this.verify(token, "refresh");
  }
}

export class UserService {
  constructor(
    private readonly repository: UserRepository,
    private readonly tokenService: TokenService
  ) {}

  private async issueTokens(
    user: Pick<User, "id" | "role">
  ): Promise<SuperAdminRefreshResponse> {
    const [accessToken, refreshToken] = await Promise.all([
      this.tokenService.createAccessToken(user),
      this.tokenService.createRefreshToken(user),
    ]);
    return { accessToken, refreshToken };
  }

  async login(input: SuperAdminLoginRequest): Promise<SuperAdminLoginResponse> {
    const user = await this.repository.findSuperAdminByEmail(input.email);

    if (!user || !(await verifyPassword(input.password, user.password))) {
      throw new ApiError("Неверный email или пароль", HttpStatus.UNAUTHORIZED);
    }

    const tokens = await this.issueTokens(user);

    return {
      user: toSuperAdminUserDto(user),
      ...tokens,
    };
  }

  private async activeSuperAdmin(id: string) {
    const user = await this.repository.findSuperAdminById(id);
    if (!user)
      throw new ApiError(
        "Super admin не найден или заблокирован",
        HttpStatus.UNAUTHORIZED
      );
    return user;
  }

  async refresh(
    input: SuperAdminRefreshRequest
  ): Promise<SuperAdminRefreshResponse> {
    const userId = await this.tokenService.verifyRefreshToken(
      input.refreshToken
    );
    const user = await this.activeSuperAdmin(userId);

    return this.issueTokens(user);
  }

  verifySuperAdminToken(token: string): Promise<string> {
    return this.tokenService.verifyAccessToken(token);
  }

  async getCurrentSuperAdmin(accessToken: string): Promise<SuperAdminUserDto> {
    const userId = await this.tokenService.verifyAccessToken(accessToken);
    const user = await this.activeSuperAdmin(userId);

    return toSuperAdminUserDto(user);
  }

  getRestaurantUserPage(
    db: SuperAdminDb,
    pagination: ResolvedSearchPaginationQuery
  ) {
    return this.repository.findRestaurantUserPage(db, pagination);
  }

  async getRestaurantUserById(
    db: SuperAdminDb,
    userId: string
  ): Promise<RestaurantUser> {
    return requireRecord(
      "user",
      await this.repository.findRestaurantUserById(db, userId)
    );
  }

  async createRestaurantUser(
    db: SuperAdminDb,
    input: CreateRestaurantUserRequest
  ): Promise<RestaurantUser> {
    return withRepositoryErrors("user", async () =>
      this.repository.createRestaurantUser(db, {
        ...input,
        password: await hashPassword(input.password),
      })
    );
  }

  async updateRestaurantUser(
    db: SuperAdminDb,
    userId: string,
    input: UpdateRestaurantUserRequest
  ): Promise<RestaurantUser> {
    const data = {
      ...input,
      ...(input.password
        ? { password: await hashPassword(input.password) }
        : {}),
    };

    return withRepositoryErrors("user", () =>
      this.repository.updateRestaurantUser(db, userId, data)
    );
  }

  async deleteRestaurantUser(
    db: SuperAdminDb,
    userId: string
  ): Promise<RestaurantUser> {
    return withRepositoryErrors("user", () =>
      this.repository.deleteRestaurantUser(db, userId)
    );
  }

  getEmployeePage(
    restaurantId: string,
    pagination: ResolvedSearchPaginationQuery
  ) {
    return this.repository.findEmployeePage(restaurantId, pagination);
  }

  async getEmployeeById(
    restaurantId: string,
    employeeId: string
  ): Promise<RestaurantUser> {
    return requireRecord(
      "employee",
      await this.repository.findEmployeeById(restaurantId, employeeId)
    );
  }

  async createEmployee(
    restaurantId: string,
    input: CreateEmployeeRequest
  ): Promise<RestaurantUser> {
    return withRepositoryErrors("employee", async () =>
      this.repository.createEmployee(restaurantId, {
        ...input,
        password: await hashPassword(input.password),
      })
    );
  }

  async updateEmployee(
    restaurantId: string,
    employeeId: string,
    input: UpdateEmployeeRequest
  ): Promise<RestaurantUser> {
    return withRepositoryErrors("employee", () =>
      this.repository.updateEmployee(restaurantId, employeeId, input)
    );
  }

  async updateEmployeeStatus(
    restaurantId: string,
    employeeId: string,
    isActive: boolean
  ): Promise<RestaurantUser> {
    return withRepositoryErrors("employee", () =>
      this.repository.updateEmployeeStatus(restaurantId, employeeId, isActive)
    );
  }
}

export const userService = new UserService(
  userRepository,
  new JwtTokenService()
);
