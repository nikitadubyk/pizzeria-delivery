import { EMPTY_CART, type CartDto, type CartEntry } from "@/api-contracts/cart";
import { RESTAURANT_SLUG_HEADER } from "@/api-contracts/restaurants";
import { findPublicRestaurantBySlug } from "@/lib/prisma";
import type { PricingRestaurant } from "@/lib/pricing/quote.repository";
import {
  quoteOrder,
  throwUnavailableSelection,
} from "@/lib/pricing/quote-order";
import { requireRecord } from "../common/repository-errors";
import { validateRequestData } from "../common/validate-request";
import { toCartDto } from "./cart.mapper";
import { cartSlugSchema } from "./cart.validation";

export async function cartRestaurant(request: Request) {
  const slug = await validateRequestData(
    request.headers.get(RESTAURANT_SLUG_HEADER),
    cartSlugSchema
  );
  const restaurant = await findPublicRestaurantBySlug(slug);
  return requireRecord(
    "restaurant",
    restaurant?.status === "ACTIVE" ? restaurant : null
  );
}

export async function priceCart(
  restaurant: PricingRestaurant,
  {
    items,
    changedId,
    prune,
  }: { items: CartEntry[]; changedId?: string; prune?: boolean }
): Promise<CartDto> {
  if (!items.length) return EMPTY_CART;
  const quote = await quoteOrder(restaurant, items, "cart");
  const cart = toCartDto(items, quote);
  if (changedId && !cart.lines.some((line) => line.id === changedId)) {
    throwUnavailableSelection();
  }
  return prune ? { ...cart, unavailable: [] } : cart;
}
