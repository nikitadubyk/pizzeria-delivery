import type { RestaurantDto } from "@/api-contracts";
import { joinStrings } from "@/lib/join-strings";
import type { RestaurantOption } from "./types";

export const COST_REPORT_LIMIT = 10;
export const RESTAURANT_OPTIONS_LIMIT = 30;

export const invoiceDialogTitles = {
  issue: "Выставить счёт?",
  issued: "Счёт выставлен",
  history: "Выставленные счета",
} as const;

export function getRestaurantOptions(
  restaurants: readonly RestaurantDto[],
  selected: RestaurantOption | null
): RestaurantOption[] {
  const options = restaurants.map(({ id, name, slug }) => ({
    value: id,
    label: joinStrings([name, slug], " · "),
  }));
  if (selected && !options.some(({ value }) => value === selected.value)) {
    options.unshift(selected);
  }
  return options;
}
