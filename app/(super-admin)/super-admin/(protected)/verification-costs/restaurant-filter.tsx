"use client";

import { useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { Select } from "@/components/ui";
import { useGetRestaurantsQuery } from "@/store/api/super-admin.api";
import { getRestaurantOptions, RESTAURANT_OPTIONS_LIMIT } from "./config";
import type { RestaurantFilterProps } from "./types";

export const RestaurantFilter = ({
  value,
  onChange,
}: RestaurantFilterProps) => {
  const [search, setSearch] = useState("");
  const [term] = useDebouncedValue(
    search === value?.label ? "" : search.trim(),
    300
  );
  const { currentData, isFetching } = useGetRestaurantsQuery({
    page: 1,
    limit: RESTAURANT_OPTIONS_LIMIT,
    search: term || undefined,
  });

  return (
    <Select
      label="Ресторан"
      placeholder="Все рестораны"
      className="min-w-0 flex-1 sm:max-w-96"
      clearable
      searchable
      clearButtonProps={{ "aria-label": "Сбросить ресторан" }}
      nothingFoundMessage={isFetching ? "Поиск…" : "Ресторан не найден"}
      data={getRestaurantOptions(currentData?.items ?? [], value)}
      value={value?.value ?? null}
      onSearchChange={setSearch}
      onChange={(id, option) => onChange(id ? option : null)}
    />
  );
};
