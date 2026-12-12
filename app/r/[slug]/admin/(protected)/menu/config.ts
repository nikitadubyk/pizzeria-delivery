import { IconArrowDown, IconArrowUp } from "@tabler/icons-react";

import type { ProductListItemDto } from "@/api-contracts";

export const PRODUCTS_PER_PAGE = 20;
export const CATEGORY_QUERY_PARAM = "categoryId";

export const MOVE_ACTIONS = [
  { direction: "up", label: "вверх", Icon: IconArrowUp, offset: -1 },
  { direction: "down", label: "вниз", Icon: IconArrowDown, offset: 1 },
] as const;

export function getCategoryNeighbor(
  product: ProductListItemDto,
  neighbor?: ProductListItemDto,
  pageNeighborId?: string | null
): string | null | undefined {
  if (!neighbor) return pageNeighborId;
  return neighbor.categoryId === product.categoryId ? neighbor.id : null;
}
