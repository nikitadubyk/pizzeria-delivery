import type { RestaurantScheduleSettings } from "@/api-contracts";

export type RestaurantSettingsFormValues = RestaurantScheduleSettings & {
  deliveryPrice: number | string;
  primaryColor: string;
};
