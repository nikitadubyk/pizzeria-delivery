import { useDebouncedCallback } from "@mantine/hooks";
import { useEffect, useRef, useState } from "react";

import { addressSearchEnabled, fetchAddressSuggestions } from "./dadata";
import type { AddressSearchState } from "./types";

const idle: AddressSearchState = {
  query: "",
  suggestions: [],
  loading: false,
  notice: "",
};

export function useAddressSearch(value: string, city?: string) {
  const [state, setState] = useState(idle);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  const lookup = useDebouncedCallback(
    async (query: string, searchCity?: string) => {
      if (query !== value.trim() || city !== searchCity) return;
      request.current = new AbortController();
      const { signal } = request.current;
      const result = { ...idle, query, city };
      setState({ ...result, loading: true });

      try {
        const suggestions = await fetchAddressSuggestions(query, city, signal);
        if (signal.aborted) return;

        setState({
          ...result,
          suggestions,
          notice: suggestions.length
            ? ""
            : "Адрес не найден. Можно ввести его вручную.",
        });
      } catch {
        if (signal.aborted) return;
        setState({
          ...result,
          notice: "Подсказки недоступны. Введите адрес вручную.",
        });
      }
    },
    350
  );

  function clear() {
    lookup.cancel();
    request.current?.abort();
    setState(idle);
  }

  function search(text: string) {
    clear();
    const query = text.trim();
    if (addressSearchEnabled && query.length >= 3) lookup(query, city);
  }

  const current = state.query === value.trim() && state.city === city;
  const { suggestions, loading, notice } = current ? state : idle;
  return {
    enabled: addressSearchEnabled,
    search,
    clear,
    suggestions,
    loading,
    notice,
  };
}
