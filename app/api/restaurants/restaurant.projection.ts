import type { Prisma } from "@/app/generated/prisma/client";
import { restaurantIdentitySelect } from "@/lib/prisma";

export const restaurantSelect = {
  ...restaurantIdentitySelect,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.RestaurantSelect;
