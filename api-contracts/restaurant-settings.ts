import type { DeliveryShift } from "@/lib/delivery-time";
import type { PaymentMethod } from "./payments";

export const DELIVERY_PRICE_MAX = 2_147_483_647;
export const RESTAURANT_PRIMARY_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
export const DELIVERY_INTERVALS = [15, 30, 60] as const;

export type AddressCoordinates = [longitude: number, latitude: number];
export type DeliveryInterval = (typeof DELIVERY_INTERVALS)[number];
export type WorkingDay = DeliveryShift & { closed: boolean };

export type RestaurantScheduleSettings = {
  workingHours: WorkingDay[];
  intervalMinutes: DeliveryInterval;
  leadMinutes: number;
};

export type RestaurantSettingsDto = RestaurantScheduleSettings & {
  city: string | null;
  address: string | null;
  coordinates: AddressCoordinates | null;
  phone: string | null;
  addressComment: string | null;
  deliveryEnabled: boolean;
  deliveryPrice: number;
  pickupEnabled: boolean;
  paymentMethods: PaymentMethod[];
  primaryColor: string | null;
};

export type UpdateRestaurantSettingsRequest = Partial<RestaurantSettingsDto>;
