import type {
  EmployeeDto,
  RestaurantUserDto,
  SuperAdminUserDto,
} from "@/api-contracts";
import type { RestaurantUser } from "@/app/api/users/types";
import type { User } from "@/app/generated/prisma/client";

export const toSuperAdminUserDto = (
  user: Omit<User, "password">
): SuperAdminUserDto => ({
  id: user.id,
  restaurantId: null,
  phone: user.phone,
  email: user.email,
  name: user.name,
  role: "SUPER_ADMIN",
  isActive: user.isActive,
  createdAt: user.createdAt.toISOString(),
  updatedAt: user.updatedAt.toISOString(),
});

export const toRestaurantUserDto = (
  user: RestaurantUser
): RestaurantUserDto => {
  if (
    !user.restaurantId ||
    !user.restaurant ||
    !user.phone ||
    user.role === "SUPER_ADMIN"
  )
    throw new Error("Expected restaurant staff");
  return {
    id: user.id,
    restaurantId: user.restaurantId,
    restaurant: user.restaurant,
    phone: user.phone,
    email: user.email,
    name: user.name,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
};

export function toEmployeeDto(user: RestaurantUser): EmployeeDto {
  const dto = toRestaurantUserDto(user);
  if (dto.role !== "EMPLOYEE") throw new Error("Expected employee");
  return { ...dto, role: dto.role };
}
