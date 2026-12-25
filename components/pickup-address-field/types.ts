import type { FooterSalesPoint } from "@/components/app-footer/types";

export type PickupPoint = FooterSalesPoint & { id: string };

export type PickupAddressFieldProps = {
  name: string;
  points: readonly PickupPoint[];
  disabled?: boolean;
};
