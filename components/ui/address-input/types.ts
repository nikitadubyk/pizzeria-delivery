import type { AddressCoordinates } from "@/api-contracts/restaurant-settings";
import type { AppInputProps } from "../input";

export type { AddressCoordinates };

export type AppAddressInputProps = Omit<
  AppInputProps,
  "value" | "defaultValue" | "onChange" | "rightSection"
> & {
  city?: string;
  value: string;
  onChange: (address: string, coordinates: AddressCoordinates | null) => void;
};

export type DaDataSuggestion = {
  value: string;
  data: {
    house: string | null;
    geo_lon: string | null;
    geo_lat: string | null;
    qc_geo: string | null;
  };
};

export type DaDataResponse = {
  suggestions: DaDataSuggestion[];
};

export type AddressSuggestion = {
  value: string;
  coordinates: AddressCoordinates | null;
};

export type AddressSearchState = {
  query: string;
  city?: string;
  suggestions: AddressSuggestion[];
  notice: string;
  loading: boolean;
};
