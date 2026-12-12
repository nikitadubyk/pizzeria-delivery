import type { Restaurant, User } from "@/app/generated/prisma/client";

type RestaurantAuthIdentity = Pick<
  Restaurant,
  "id" | "name" | "slug" | "status"
>;

export type RestaurantAuthUser = User & {
  restaurant: RestaurantAuthIdentity | null;
};

export type RestaurantSessionUser = Pick<
  RestaurantAuthUser,
  | "id"
  | "name"
  | "role"
  | "restaurantId"
  | "isActive"
  | "authVersion"
  | "restaurant"
>;

export type AccessibleRestaurantUser = RestaurantSessionUser & {
  restaurantId: string;
  restaurant: RestaurantAuthIdentity;
  role: "OWNER" | "EMPLOYEE";
};

export interface RestaurantAuthRepository {
  findCandidates(login: string): Promise<RestaurantAuthUser[]>;
  findUser(
    restaurantId: string,
    userId: string
  ): Promise<RestaurantSessionUser | null>;
}
