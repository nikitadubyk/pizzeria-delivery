import type {
  RestaurantSettingsDto,
  WorkingDay,
} from "@/api-contracts/restaurant-settings";
import { PAYMENT_METHODS } from "@/api-contracts/payments";

export const settingsDefaults = {
  city: null,
  address: null,
  phone: null,
  addressComment: null,
  deliveryEnabled: true,
  pickupEnabled: true,
  paymentMethods: PAYMENT_METHODS,
  primaryColor: null,
  deliveryPrice: 0,
  intervalMinutes: 15,
  leadMinutes: 30,
} as const;

export const createWorkingWeek = (
  day: WorkingDay = { open: "", close: "", closed: true }
): WorkingDay[] => Array.from({ length: 7 }, () => ({ ...day }));

export const createRestaurantSettings = (): RestaurantSettingsDto => ({
  ...settingsDefaults,
  coordinates: null,
  paymentMethods: [...settingsDefaults.paymentMethods],
  workingHours: createWorkingWeek(),
});
