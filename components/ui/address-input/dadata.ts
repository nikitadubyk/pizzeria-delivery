import axios from "axios";
import type {
  AddressCoordinates,
  AddressSuggestion,
  DaDataResponse,
  DaDataSuggestion,
} from "./types";

const token = process.env.NEXT_PUBLIC_DADATA_API_KEY?.trim();
export const addressSearchEnabled = Boolean(token);

function houseCoordinates(
  data: DaDataSuggestion["data"]
): AddressCoordinates | null {
  // DaData can return the center of the street or the nearest house.
  if (!data.house || data.qc_geo !== "0" || !data.geo_lon || !data.geo_lat)
    return null;

  const longitude = Number(data.geo_lon);
  const latitude = Number(data.geo_lat);
  return Math.abs(longitude) <= 180 && Math.abs(latitude) <= 90
    ? [longitude, latitude]
    : null;
}

export async function fetchAddressSuggestions(
  query: string,
  city: string | undefined,
  signal: AbortSignal
): Promise<AddressSuggestion[]> {
  const { data } = await axios.post<DaDataResponse>(
    "https://suggestions.dadata.ru/suggestions/api/4_1/rs/suggest/address",
    {
      query,
      count: 5,
      from_bound: { value: "street" },
      to_bound: { value: "house" },
      restrict_value: true,
      locations: city ? [{ city }] : undefined,
    },
    {
      headers: { Authorization: `Token ${token}` },
      timeout: 6000,
      signal,
    }
  );

  return data.suggestions
    .filter((item) => item?.value && item.data)
    .map(({ value, data }) => ({ value, coordinates: houseCoordinates(data) }));
}
