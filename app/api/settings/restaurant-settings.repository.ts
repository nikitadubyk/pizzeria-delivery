import type { UpdateRestaurantSettingsRequest } from "@/api-contracts";
import type { Prisma } from "@/app/generated/prisma/client";
import { getRestaurantDb } from "@/lib/prisma";

const scheduleSelect = {
  workingHours: true,
  intervalMinutes: true,
  leadMinutes: true,
} satisfies Prisma.RestaurantSelect;
const restaurantSettingsSelect = {
  ...scheduleSelect,
  deliveryPrice: true,
  primaryColor: true,
} satisfies Prisma.RestaurantSelect;

export type ScheduleRecord = Prisma.RestaurantGetPayload<{
  select: typeof scheduleSelect;
}>;
export type SettingsRecord = Prisma.RestaurantGetPayload<{
  select: typeof restaurantSettingsSelect;
}>;

export type RestaurantSettingsRepository = {
  find(restaurantId: string): Promise<SettingsRecord | null>;
  findSchedule(restaurantId: string): Promise<ScheduleRecord | null>;
  update(
    restaurantId: string,
    data: UpdateRestaurantSettingsRequest
  ): Promise<SettingsRecord>;
};

export const restaurantSettingsRepository: RestaurantSettingsRepository = {
  findSchedule: (restaurantId) =>
    getRestaurantDb(restaurantId).restaurant.findUnique({
      where: { id: restaurantId, status: "ACTIVE" },
      select: scheduleSelect,
    }),
  find: (restaurantId) =>
    getRestaurantDb(restaurantId).restaurant.findUnique({
      where: { id: restaurantId },
      select: restaurantSettingsSelect,
    }),
  update: (restaurantId, data) =>
    getRestaurantDb(restaurantId).restaurant.update({
      where: { id: restaurantId },
      data,
      select: restaurantSettingsSelect,
    }),
};
