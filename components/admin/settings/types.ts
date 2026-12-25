import type { Icon } from "@tabler/icons-react";
import type { RestaurantSettingsDto } from "@/api-contracts";

type TextField =
  "city" | "address" | "addressComment" | "phone" | "primaryColor";

export type RestaurantSettingsFormValues = Omit<
  RestaurantSettingsDto,
  TextField | "deliveryPrice"
> &
  Record<TextField, string> & {
    deliveryPrice: number | string;
  };

export type SettingsFieldsProps = {
  disabled: boolean;
};

export type SettingsSectionHeadingProps = {
  icon: Icon;
  title: string;
  children?: string;
};
