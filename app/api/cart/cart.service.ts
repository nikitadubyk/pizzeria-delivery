import {
  EMPTY_CART,
  cartEntries,
  type CartDto,
  type CartEntry,
} from "@/api-contracts/cart";
import { getRestaurantDb } from "@/lib/prisma";
import type { PricingRestaurant } from "@/lib/pricing/quote.repository";
import {
  quoteMenu,
  quoteOrder,
  throwUnavailableSelection,
} from "@/lib/pricing/quote-order";
import type { StorefrontMenuCategory } from "@/lib/storefront-menu";
import {
  assertCustomerRequest,
  authHostAllowed,
  resolveStorefront,
} from "../customer-auth/request";
import { currentCustomerSession } from "../customer-auth/session";
import { toCartDto } from "./cart.mapper";
import {
  createCart,
  findCart,
  lockCart,
  updateStoredCart,
} from "./cart.repository";
import { guestCartHash, newGuestCart, setGuestCookie } from "./guest";
import type { CartOwner, Change } from "./types";

async function cartOwner(
  restaurantId: string,
  customerId?: string
): Promise<CartOwner | null> {
  if (customerId) return { customerId };
  const guestTokenHash = await guestCartHash(restaurantId);
  return guestTokenHash ? { guestTokenHash } : null;
}

export async function storefrontCart(
  restaurant: PricingRestaurant,
  customerId?: string
): Promise<CartEntry[]> {
  const owner = await cartOwner(restaurant.id, customerId);
  if (!owner) return [];
  const cart = await findCart(getRestaurantDb(restaurant.id), owner);
  return cart?.items ?? [];
}

export function initialCart(
  restaurant: PricingRestaurant,
  items: CartEntry[],
  products: StorefrontMenuCategory["products"]
): CartDto {
  if (!items.length) return EMPTY_CART;
  return toCartDto(items, quoteMenu(restaurant, items, products, "cart"));
}

async function cartContext(request: Request) {
  assertCustomerRequest(request);
  const restaurant = await resolveStorefront(request);
  const session = authHostAllowed(restaurant.id, request.headers.get("host"))
    ? await currentCustomerSession(restaurant.id)
    : null;
  return { restaurant, customerId: session?.customerId };
}

export async function refreshCart(request: Request): Promise<CartDto> {
  const { restaurant, customerId } = await cartContext(request);
  const items = await storefrontCart(restaurant, customerId);
  if (!items.length) return EMPTY_CART;
  return toCartDto(items, await quoteOrder(restaurant, items, "cart"));
}

export async function changeCart(
  request: Request,
  change: Change
): Promise<CartDto> {
  const { restaurant, customerId } = await cartContext(request);
  const owner = await cartOwner(restaurant.id, customerId);
  const db = getRestaurantDb(restaurant.id);
  const { cart, token } = await db.$transaction(async (tx) => {
    if (owner) await lockCart(tx, restaurant.id, owner);
    const current = owner && (await findCart(tx, owner));
    const { items, changedId, prune } = change(current?.items ?? []);
    const cart = items.length
      ? toCartDto(items, await quoteOrder(restaurant, items, "cart", tx))
      : EMPTY_CART;
    if (changedId && !cart.lines.some((line) => line.id === changedId)) {
      throwUnavailableSelection();
    }
    const result = prune ? { ...cart, unavailable: [] } : cart;
    const entries = prune ? cartEntries(result) : items;
    if (current) {
      await updateStoredCart(tx, current.id, entries);
      return {
        cart: result,
        token: !customerId && !entries.length ? "" : undefined,
      };
    }
    if (!entries.length) return { cart: result };
    if (customerId) {
      await createCart(tx, restaurant.id, { customerId }, entries);
      return { cart: result };
    }
    const { token, ...guest } = newGuestCart();
    await createCart(tx, restaurant.id, guest, entries);
    return { cart: result, token };
  });
  if (token !== undefined) await setGuestCookie(restaurant.id, token);
  return cart;
}
