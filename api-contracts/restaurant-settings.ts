import type { DeliveryShift } from "@/lib/delivery-time";

export const DELIVERY_PRICE_MAX = 2_147_483_647;
export const RESTAURANT_PRIMARY_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
export const DELIVERY_INTERVALS = [15, 30, 60] as const;

export type DeliveryInterval = (typeof DELIVERY_INTERVALS)[number];
export type WorkingDay = DeliveryShift & { closed: boolean };

export type RestaurantScheduleSettings = {
  workingHours: WorkingDay[];
  intervalMinutes: DeliveryInterval;
  leadMinutes: number;
};

export type RestaurantSettingsDto = RestaurantScheduleSettings & {
  deliveryPrice: number;
  primaryColor: string | null;
};

export type UpdateRestaurantSettingsRequest = Partial<RestaurantSettingsDto>;
