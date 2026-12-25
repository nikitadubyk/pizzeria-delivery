import type { AddressCoordinates } from "@/components/ui/address-input";

export type DeliveryAddress = {
  address: string;
  coordinates: AddressCoordinates | null;
  entrance: string;
  floor: string;
  intercom: string;
  comment: string;
};

export type DeliveryAddressFieldProps = {
  name: string;
  city?: string;
  disabled?: boolean;
};
