import { createQueryUrl } from "@/lib/url-query";

export const SEARCH_QUERY_PARAM = "search";
export const PAGE_QUERY_PARAM = "page";

export const normalizeSearchQuery = (value: string | null | undefined) =>
  value?.trim() ?? "";

export function createSearchUrl(
  pathname: string,
  serializedSearchParams: string,
  value: string
) {
  return createQueryUrl(pathname, serializedSearchParams, {
    [SEARCH_QUERY_PARAM]: normalizeSearchQuery(value) || null,
    [PAGE_QUERY_PARAM]: null,
  });
}
