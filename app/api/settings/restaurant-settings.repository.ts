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
  city: true,
  address: true,
  longitude: true,
  latitude: true,
  phone: true,
  addressComment: true,
  deliveryEnabled: true,
  deliveryPrice: true,
  pickupEnabled: true,
  paymentMethods: true,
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
  update: (restaurantId, { coordinates, ...data }) =>
    getRestaurantDb(restaurantId).restaurant.update({
      where: { id: restaurantId },
      data:
        coordinates === undefined
          ? data
          : {
              ...data,
              longitude: coordinates?.[0] ?? null,
              latitude: coordinates?.[1] ?? null,
            },
      select: restaurantSettingsSelect,
    }),
};
